#!/usr/bin/env bash
#
# BubbleOS Builder (ARM64 UEFI)
#
# Outputs:
# - bubbleos_installer_arm64.img : bootable UEFI installer disk image (attach as VM hard disk)
# - bubbleos_payload_disk.img    : payload disk image that gets copied to the target disk (also bootable)
#
# Notes:
# - UEFI FAT32 has a 4 GiB single-file limit, so the installer stores the payload as split parts.
# - This script targets VMware Fusion on Apple Silicon (ARM64 UEFI).

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
UI_DIR="$PROJECT_ROOT/bubbleos node"
KERNEL_DIR="$PROJECT_ROOT/kernel"
UEFI_DIR="$PROJECT_ROOT/uefi"
ISO_DIR="$PROJECT_ROOT/iso"
BUILD_DIR="$PROJECT_ROOT/build"

OUT_INSTALLER_IMG="$PROJECT_ROOT/bubbleos_installer_arm64.img"
OUT_PAYLOAD_IMG="$PROJECT_ROOT/bubbleos_payload_disk.img"
OUT_BUNDLE_ISO="$PROJECT_ROOT/bubbleos_bundle_arm64.iso"

# Sizing (tunable)
# Use BUBBLEOS_PROFILE=big to build multi-GB images (slower, but feels like a “real” installer).
BUBBLEOS_PROFILE="${BUBBLEOS_PROFILE:-dev}"
BUBBLEOS_ALLOCATE="${BUBBLEOS_ALLOCATE:-0}"
BUBBLEOS_BUNDLE_ISO="${BUBBLEOS_BUNDLE_ISO:-1}"
if [[ "$BUBBLEOS_PROFILE" == "big" ]]; then
  BASE_SYSTEM_MB="${BASE_SYSTEM_MB:-2048}"
  PAYLOAD_MB="${PAYLOAD_MB:-8192}"
  PAYLOAD_PART_MB="${PAYLOAD_PART_MB:-1000}"
  # Extra content to make the image feel "real": multiple pack files (each <= 512MiB).
  FEATURE_PACK_TOTAL_MB="${FEATURE_PACK_TOTAL_MB:-1024}"
  FEATURE_PACK_FILE_MB="${FEATURE_PACK_FILE_MB:-256}"
  FEATURE_PACK_RANDOM="${FEATURE_PACK_RANDOM:-0}"
else
  BASE_SYSTEM_MB="${BASE_SYSTEM_MB:-256}"
  PAYLOAD_MB="${PAYLOAD_MB:-1024}"
  PAYLOAD_PART_MB="${PAYLOAD_PART_MB:-1000}"
  FEATURE_PACK_TOTAL_MB="${FEATURE_PACK_TOTAL_MB:-0}"
  FEATURE_PACK_FILE_MB="${FEATURE_PACK_FILE_MB:-256}"
  FEATURE_PACK_RANDOM="${FEATURE_PACK_RANDOM:-0}"
fi

# Installer disk is now small; the payload lives on a separate disk image.
INSTALLER_MB="${INSTALLER_MB:-1024}"

# Payload split size must be < 4GiB (FAT32 single-file limit).

GREEN=$'\033[0;32m'
BLUE=$'\033[0;34m'
RED=$'\033[0;31m'
NC=$'\033[0m'

log() { printf "%s%s%s\n" "${BLUE}" "$*" "${NC}"; }
ok() { printf "%s%s%s\n" "${GREEN}" "$*" "${NC}"; }
err() { printf "%s%s%s\n" "${RED}" "$*" "${NC}" 1>&2; }

need_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    err "Missing required command: $1"
    return 1
  fi
}

detect_llvm_prefix() {
  if [[ -n "${LLVM_PREFIX:-}" && -d "${LLVM_PREFIX:-}/bin" ]]; then
    echo "$LLVM_PREFIX"
    return 0
  fi
  if command -v brew >/dev/null 2>&1; then
    local p
    p="$(brew --prefix llvm 2>/dev/null || true)"
    if [[ -n "$p" && -d "$p/bin" ]]; then
      echo "$p"
      return 0
    fi
  fi
  if [[ -d "/opt/homebrew/opt/llvm/bin" ]]; then
    echo "/opt/homebrew/opt/llvm"
    return 0
  fi
  if [[ -d "/usr/local/opt/llvm/bin" ]]; then
    echo "/usr/local/opt/llvm"
    return 0
  fi
  return 1
}

detect_lld_prefix() {
  if [[ -n "${LLD_PREFIX:-}" && -d "${LLD_PREFIX:-}/bin" ]]; then
    echo "$LLD_PREFIX"
    return 0
  fi
  if command -v brew >/dev/null 2>&1; then
    local p
    p="$(brew --prefix lld 2>/dev/null || true)"
    if [[ -n "$p" && -d "$p/bin" ]]; then
      echo "$p"
      return 0
    fi
  fi
  if [[ -d "/opt/homebrew/opt/lld/bin" ]]; then
    echo "/opt/homebrew/opt/lld"
    return 0
  fi
  if [[ -d "/usr/local/opt/lld/bin" ]]; then
    echo "/usr/local/opt/lld"
    return 0
  fi
  return 1
}

cleanup_mount() {
  local mountpoint="$1"
  local dev="$2"
  if [[ -n "$mountpoint" && -d "$mountpoint" ]]; then
    hdiutil detach "$mountpoint" >/dev/null 2>&1 || true
    rmdir "$mountpoint" >/dev/null 2>&1 || true
  fi
  if [[ -n "$dev" ]]; then
    hdiutil detach "$dev" >/dev/null 2>&1 || true
  fi
}

format_esp_fat32_image() {
  local img="$1"
  local mb="$2"
  local volname="$3"

  rm -f "$img"
  # By default we keep images sparse (fast, low disk usage). Set BUBBLEOS_ALLOCATE=1 to force full allocation.
  if [[ "$BUBBLEOS_ALLOCATE" == "1" ]]; then
    dd if=/dev/zero of="$img" bs=1m count="$mb" 2>/dev/null
  else
    truncate -s "${mb}m" "$img"
  fi

  local dev
  dev="$(hdiutil attach -nomount "$img" | head -n 1 | awk '{print $1}')"
  if [[ -z "$dev" ]]; then
    err "Failed to attach image: $img"
    return 1
  fi

  # Create a GPT disk with a single FAT32 partition. VMware UEFI will search for \EFI\BOOT\BOOTAA64.EFI.
  # (diskutil may mark it as "Microsoft Basic Data", but the boot path is still correct for VMware.)
  diskutil partitionDisk "$dev" GPT "MS-DOS FAT32" "$volname" 100% >/dev/null

  diskutil unmountDisk "$dev" >/dev/null 2>&1 || true
  hdiutil detach "$dev" >/dev/null 2>&1 || true
}

mount_image() {
  local img="$1"
  local mp
  mp="$(mktemp -d /tmp/bubbleos_mount.XXXXXX)"
  hdiutil attach "$img" -mountpoint "$mp" -nobrowse -owners off >/dev/null
  echo "$mp"
}

unmount_image() {
  local mp="$1"
  hdiutil detach "$mp" >/dev/null
  rmdir "$mp" >/dev/null 2>&1 || true
}

write_startup_nsh() {
  local mp="$1"
  # QEMU/EDK2 often drops into the UEFI shell instead of auto-booting a "basic data" FAT partition.
  # A startup.nsh at the volume root is a reliable cross-firmware bootstrap.
  cat > "$mp/startup.nsh" <<'EOF'
echo -off
if exist fs0:\EFI\BOOT\BOOTAA64.EFI then
  fs0:\EFI\BOOT\BOOTAA64.EFI
endif
if exist fs1:\EFI\BOOT\BOOTAA64.EFI then
  fs1:\EFI\BOOT\BOOTAA64.EFI
endif
if exist fs2:\EFI\BOOT\BOOTAA64.EFI then
  fs2:\EFI\BOOT\BOOTAA64.EFI
endif
if exist fs3:\EFI\BOOT\BOOTAA64.EFI then
  fs3:\EFI\BOOT\BOOTAA64.EFI
endif
if exist fs4:\EFI\BOOT\BOOTAA64.EFI then
  fs4:\EFI\BOOT\BOOTAA64.EFI
endif
if exist fs5:\EFI\BOOT\BOOTAA64.EFI then
  fs5:\EFI\BOOT\BOOTAA64.EFI
endif
if exist fs6:\EFI\BOOT\BOOTAA64.EFI then
  fs6:\EFI\BOOT\BOOTAA64.EFI
endif
if exist fs7:\EFI\BOOT\BOOTAA64.EFI then
  fs7:\EFI\BOOT\BOOTAA64.EFI
endif
if exist fs8:\EFI\BOOT\BOOTAA64.EFI then
  fs8:\EFI\BOOT\BOOTAA64.EFI
endif
if exist fs9:\EFI\BOOT\BOOTAA64.EFI then
  fs9:\EFI\BOOT\BOOTAA64.EFI
endif
echo BubbleOS BOOTAA64.EFI not found.
EOF
}

write_vmdk_descriptor() {
  local flat="$1"   # backing raw image path
  local out="$2"    # descriptor path

  local bytes
  bytes="$(stat -f%z "$flat")"
  local sectors=$((bytes / 512))
  local cid
  cid="$(printf "%08x" $((RANDOM * RANDOM & 0xffffffff)))"

  cat > "$out" <<EOF
# Disk DescriptorFile
version=1
CID=${cid}
parentCID=ffffffff
createType="monolithicFlat"

# Extent description
RW ${sectors} FLAT "$(basename "$flat")" 0

# The Disk Data Base
ddb.adapterType = "nvme"
ddb.geometry.sectors = "63"
ddb.geometry.heads = "255"
ddb.virtualHWVersion = "20"
EOF
}

main() {
  log "--- BubbleOS Builder (ARM64 UEFI) ---"

  # Clean up any stale mounts from aborted builds (best-effort).
  if mount | rg -q "bubbleos_mount\\." 2>/dev/null; then
    for mp in /private/tmp/bubbleos_mount.*; do
      [[ -d "$mp" ]] || continue
      hdiutil detach "$mp" >/dev/null 2>&1 || true
      rmdir "$mp" >/dev/null 2>&1 || true
    done
  fi

  need_cmd python3
  need_cmd hdiutil
  need_cmd diskutil
  need_cmd dd
  need_cmd truncate
  need_cmd npm
  need_cmd ln

  local llvm
  if ! llvm="$(detect_llvm_prefix)"; then
    err "LLVM toolchain not found."
    err "Install with: brew install llvm"
    err "Then re-run, or set LLVM_PREFIX=/path/to/llvm"
    exit 1
  fi

  local lld
  if ! lld="$(detect_lld_prefix)"; then
    err "LLD (linker) not found."
    err "Install with: brew install lld"
    err "Then re-run, or set LLD_PREFIX=/path/to/lld"
    exit 1
  fi

  local CLANG="$llvm/bin/clang"
  local CLANGXX="$llvm/bin/clang++"
  local LLD_LINK="$lld/bin/lld-link"
  local LD_LLD="$lld/bin/ld.lld"

  if [[ ! -x "$CLANG" ]]; then
    err "Missing clang at: $CLANG"
    err "Install with: brew install llvm"
    exit 1
  fi
  if [[ ! -x "$LLD_LINK" || ! -x "$LD_LLD" ]]; then
    err "Missing required linker binaries in $lld/bin"
    err "Expected: lld-link, ld.lld"
    err "Install with: brew install lld"
    exit 1
  fi

  # Don't wipe the whole build/ directory: QEMU/VM runner state (for example build/qemu)
  # should survive normal rebuilds. Clean only what this script owns.
  rm -rf "$BUILD_DIR/uefi" "$BUILD_DIR/system" "$BUILD_DIR/bundle_iso_root"
  mkdir -p "$BUILD_DIR" "$BUILD_DIR/uefi" "$BUILD_DIR/system"

  # 1) Build UI
  log "1) Building UI (Vite)..."
  (
    cd "$UI_DIR"
    # npm ci can sometimes fail on macOS with ENOTEMPTY due to transient filesystem issues.
    # Keep the builder resilient: try ci, then a clean ci, then fall back to install.
    set +e
    npm ci
    local st1=$?
    set -e
    if [[ "$st1" != "0" ]]; then
      rm -rf node_modules || true
      set +e
      npm ci
      local st2=$?
      set -e
      if [[ "$st2" != "0" ]]; then
        npm install
      fi
    fi
    npm run build
  )
  ok "UI built."

  # 2) Generate UI bundle (dist -> C++)
  log "2) Generating UI bundle (dist -> C++)..."
  python3 "$PROJECT_ROOT/builder/gen_ui_bundle.py" \
    --dist "$UI_DIR/dist" \
    --out-include "$KERNEL_DIR/include" \
    --out-src "$KERNEL_DIR/src"
  ok "UI bundle generated at kernel/include/ui_bundle and kernel/src/ui_bundle."

  # 3) Build kernel (ELF)
  log "3) Building kernel.elf (AArch64 freestanding)..."
  ( cd "$KERNEL_DIR" && make -f Makefile_uefi_arm64 LLVM_PREFIX="$llvm" LLD_PREFIX="$lld" clean all )
  ok "Kernel built: kernel/bin/kernel.elf"

  # 4) Build UEFI app (BOOTAA64.EFI)
  log "4) Building BOOTAA64.EFI (ARM64 UEFI app)..."
  mkdir -p "$ISO_DIR/EFI/BOOT"
  mkdir -p "$BUILD_DIR/uefi"

  "$CLANG" \
    --target=aarch64-unknown-windows \
    -ffreestanding -fshort-wchar -fno-stack-protector -mno-red-zone \
    -O2 -Wall -Wextra \
    -I"$UEFI_DIR" \
    -c "$UEFI_DIR/main.c" \
    -o "$BUILD_DIR/uefi/main.obj"

  "$LLD_LINK" \
    /subsystem:efi_application \
    /entry:efi_main \
    /nodefaultlib \
    /machine:ARM64 \
    /out:"$ISO_DIR/EFI/BOOT/BOOTAA64.EFI" \
    "$BUILD_DIR/uefi/main.obj"

  ok "UEFI app built: iso/EFI/BOOT/BOOTAA64.EFI"

  # 5) Create base system placeholder
  log "5) Creating base_system.img (${BASE_SYSTEM_MB} MiB)..."
  mkdir -p "$BUILD_DIR/system"
  rm -f "$BUILD_DIR/system/base_system.img"
  dd if=/dev/zero of="$BUILD_DIR/system/base_system.img" bs=1m count="$BASE_SYSTEM_MB" 2>/dev/null
  ok "base_system.img created."

  # 5b) Create feature packs (optional, makes image big with lots of content)
  if (( FEATURE_PACK_TOTAL_MB > 0 )); then
    log "5b) Creating feature packs (${FEATURE_PACK_TOTAL_MB} MiB total)..."
    rm -rf "$BUILD_DIR/system/feature_packs"
    mkdir -p "$BUILD_DIR/system/feature_packs"
    local remaining="$FEATURE_PACK_TOTAL_MB"
    local idx=0
    while (( remaining > 0 )); do
      local chunk="$FEATURE_PACK_FILE_MB"
      if (( chunk > remaining )); then chunk="$remaining"; fi
      local out="$BUILD_DIR/system/feature_packs/pack$(printf '%03d' "$idx").bin"
      if [[ "$FEATURE_PACK_RANDOM" == "1" ]]; then
        dd if=/dev/urandom of="$out" bs=1m count="$chunk" 2>/dev/null
      else
        dd if=/dev/zero of="$out" bs=1m count="$chunk" 2>/dev/null
      fi
      remaining=$((remaining - chunk))
      idx=$((idx + 1))
    done
    ok "Feature packs created: $idx files"
  fi

  # 6) Build payload disk image (bootable)
  log "6) Building payload disk image (${PAYLOAD_MB} MiB)..."
  format_esp_fat32_image "$OUT_PAYLOAD_IMG" "$PAYLOAD_MB" "BUBPAYLOAD"
  local payload_mp
  payload_mp="$(mount_image "$OUT_PAYLOAD_IMG")"
  mkdir -p "$payload_mp/EFI/BOOT" "$payload_mp/system"
  cp "$ISO_DIR/EFI/BOOT/BOOTAA64.EFI" "$payload_mp/EFI/BOOT/BOOTAA64.EFI"
  write_startup_nsh "$payload_mp"
  cp "$KERNEL_DIR/bin/kernel.elf" "$payload_mp/kernel.elf"
  cp "$BUILD_DIR/system/base_system.img" "$payload_mp/system/base_system.img"
  echo "BUBBLEOS_PAYLOAD_V1" > "$payload_mp/BUBBLEOS.PAYLOAD"
  if (( FEATURE_PACK_TOTAL_MB > 0 )); then
    cp -R "$BUILD_DIR/system/feature_packs" "$payload_mp/system/"
  fi
  unmount_image "$payload_mp"
  ok "Payload disk built: $(basename "$OUT_PAYLOAD_IMG")"

  # 7) Build installer disk image (bootable, small; reads payload from separate disk)
  log "7) Building installer disk image (${INSTALLER_MB} MiB)..."
  format_esp_fat32_image "$OUT_INSTALLER_IMG" "$INSTALLER_MB" "BUBINSTALL"
  local inst_mp
  inst_mp="$(mount_image "$OUT_INSTALLER_IMG")"
  mkdir -p "$inst_mp/EFI/BOOT" "$inst_mp/payload"
  cp "$ISO_DIR/EFI/BOOT/BOOTAA64.EFI" "$inst_mp/EFI/BOOT/BOOTAA64.EFI"
  write_startup_nsh "$inst_mp"
  # For QEMU/EDK2 booting from the installer disk (and for a nicer "boot immediately" experience),
  # also ship the kernel alongside the installer.
  cp "$KERNEL_DIR/bin/kernel.elf" "$inst_mp/kernel.elf"
  # Marker file and brief instructions for the installer.
  cat > "$inst_mp/payload/README.TXT" <<EOF
This is the BubbleOS installer disk.

For installation, attach these disks to the VM:
1) bubbleos_installer_arm64.vmdk  (boot from this)
2) bubbleos_payload_disk.vmdk     (source payload)
3) a blank target disk            (destination)
EOF
  unmount_image "$inst_mp"
  ok "Installer disk built: $(basename "$OUT_INSTALLER_IMG")"

  log "--- Outputs ---"
  ok "Installer IMG: $OUT_INSTALLER_IMG"
  ok "Payload IMG:   $OUT_PAYLOAD_IMG"

  # VMware is happiest when you add a .vmdk. Generate descriptors that point at the .img.
  log "Generating VMware .vmdk descriptors..."
  write_vmdk_descriptor "$OUT_INSTALLER_IMG" "$PROJECT_ROOT/bubbleos_installer_arm64.vmdk"
  write_vmdk_descriptor "$OUT_PAYLOAD_IMG" "$PROJECT_ROOT/bubbleos_payload_disk.vmdk"
  ok "VMDK: $PROJECT_ROOT/bubbleos_installer_arm64.vmdk"
  ok "VMDK: $PROJECT_ROOT/bubbleos_payload_disk.vmdk"

  if [[ "$BUBBLEOS_BUNDLE_ISO" == "1" ]]; then
    log "Packaging bundle ISO (includes .img + .vmdk + docs)..."
    rm -f "$OUT_BUNDLE_ISO"
    local bundle_root="$BUILD_DIR/bundle_iso_root"
    rm -rf "$bundle_root"
    mkdir -p "$bundle_root/images"
    mkdir -p "$bundle_root/docs"

    # Hardlink large files to avoid duplicating data on disk. ISO creation will still read contents.
    ln -f "$OUT_INSTALLER_IMG" "$bundle_root/images/$(basename "$OUT_INSTALLER_IMG")"
    ln -f "$OUT_PAYLOAD_IMG" "$bundle_root/images/$(basename "$OUT_PAYLOAD_IMG")"
	    cp -f "$PROJECT_ROOT/bubbleos_installer_arm64.vmdk" "$bundle_root/images/"
	    cp -f "$PROJECT_ROOT/bubbleos_payload_disk.vmdk" "$bundle_root/images/"
	    cp -f "$PROJECT_ROOT/VMWARE_SETUP.md" "$bundle_root/docs/" 2>/dev/null || true
	    cp -f "$PROJECT_ROOT/QEMU_SETUP.md" "$bundle_root/docs/" 2>/dev/null || true

    cat > "$bundle_root/README.TXT" <<EOF
BubbleOS ARM64 Bundle

This ISO is a distribution bundle (not the primary boot medium).
It contains the VMware disks and documentation.

Steps:
1) Mount this ISO and copy the files out to a folder on your Mac.
2) In VMware Fusion, attach:
   - images/bubbleos_installer_arm64.vmdk (Disk 1, boot)
   - images/bubbleos_payload_disk.vmdk    (Disk 2, payload)
   - a blank target disk                 (Disk 3, install target)
3) Boot, press I to install, choose payload disk index, then target disk index.
EOF

    hdiutil makehybrid -o "$OUT_BUNDLE_ISO" "$bundle_root" -iso -joliet -default-volume-name "BUBBLEOS_BUNDLE" >/dev/null
    ok "Bundle ISO: $OUT_BUNDLE_ISO"
  fi
  log ""
  log "VMware Fusion (Apple Silicon) test:"
  log "1) Create a VM (Other Linux ARM64 is fine)."
  log "2) Add bubbleos_installer_arm64.vmdk as a Hard Disk and boot from it (recommended)."
  log "3) Add bubbleos_payload_disk.vmdk as a second Hard Disk (source payload)."
  log "4) Add a third blank Hard Disk as the install target (destination)."
  log "5) In BubbleOS UEFI menu: press I to install, select payload disk index, then target disk index."
  log "6) After reboot: remove installer disk and boot from the installed target disk."

  log ""
  log "Bigger (4-8GB style) builds:"
  log "  BUBBLEOS_PROFILE=big BUBBLEOS_ALLOCATE=1 ./builder/run.sh"
  log "Note: this will take longer and use real disk space."
}

main "$@"
