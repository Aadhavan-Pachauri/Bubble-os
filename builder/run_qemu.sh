#!/usr/bin/env bash
#
# QEMU runner for BubbleOS (ARM64 UEFI).
# - Boots the installer disk image under EDK2 UEFI firmware.
# - Attaches payload disk + a persistent target disk.
# - Creates a QEMU monitor socket so we can screenshot / send keys.
#
# Usage:
#   ./builder/run_qemu.sh               # build + boot with a GUI window
#   ./builder/run_qemu.sh --headless    # no window; interact via serial (kernel UART)
#   ./builder/run_qemu.sh --no-build    # reuse existing images
#
# Outputs (runtime):
#   build/qemu/monitor.sock
#   build/qemu/qemu.pid
#   build/qemu/target_disk.img
#
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD_DIR="$PROJECT_ROOT/build/qemu"

NO_BUILD=0
HEADLESS=0
CAPTURE=1
DAEMON=0
VNC=0

	while [[ $# -gt 0 ]]; do
	  case "$1" in
	    --no-build) NO_BUILD=1; shift ;;
	    --headless) HEADLESS=1; shift ;;
	    --no-capture) CAPTURE=0; shift ;;
	    --daemon) DAEMON=1; shift ;;
	    --vnc) VNC=1; shift ;;
	    *)
	      echo "Unknown arg: $1" 1>&2
	      echo "Usage: $0 [--no-build] [--headless] [--vnc] [--daemon] [--no-capture]" 1>&2
	      exit 2
	      ;;
	  esac
	done

mkdir -p "$BUILD_DIR"

INSTALLER_IMG="$PROJECT_ROOT/bubbleos_installer_arm64.img"
PAYLOAD_IMG="$PROJECT_ROOT/bubbleos_payload_disk.img"

if [[ "$NO_BUILD" == "0" ]]; then
  "$PROJECT_ROOT/builder/run.sh"
  # builder/run.sh cleans build-owned directories; ensure our QEMU state dir exists afterwards.
  mkdir -p "$BUILD_DIR"
fi

if [[ ! -f "$INSTALLER_IMG" || ! -f "$PAYLOAD_IMG" ]]; then
  echo "Missing images. Expected:" 1>&2
  echo "  $INSTALLER_IMG" 1>&2
  echo "  $PAYLOAD_IMG" 1>&2
  exit 1
fi

QEMU_BIN="${QEMU_BIN:-qemu-system-aarch64}"
if ! command -v "$QEMU_BIN" >/dev/null 2>&1; then
  echo "Missing qemu-system-aarch64. Install with: brew install qemu" 1>&2
  exit 1
fi

# Firmware blobs shipped with Homebrew QEMU.
CODE_FD="${QEMU_EFI_CODE_FD:-/opt/homebrew/share/qemu/edk2-aarch64-code.fd}"
if [[ ! -f "$CODE_FD" ]]; then
  echo "UEFI firmware not found at $CODE_FD" 1>&2
  echo "Try setting QEMU_EFI_CODE_FD=/path/to/edk2-aarch64-code.fd" 1>&2
  exit 1
fi

VARS_TEMPLATE="${QEMU_EFI_VARS_FD:-/opt/homebrew/share/qemu/edk2-arm-vars.fd}"
VARS_FD="$BUILD_DIR/edk2-vars.fd"
# Keep vars by default for smoother boots; set BUBBLEOS_QEMU_RESET_VARS=1 to wipe NVRAM.
if [[ "${BUBBLEOS_QEMU_RESET_VARS:-0}" == "1" ]]; then
  rm -f "$VARS_FD"
fi
if [[ ! -f "$VARS_FD" ]]; then
  if [[ "${BUBBLEOS_QEMU_BLANK_VARS:-0}" == "1" ]]; then
    truncate -s 64m "$VARS_FD"
  elif [[ -f "$VARS_TEMPLATE" ]]; then
    cp "$VARS_TEMPLATE" "$VARS_FD"
  else
    # Best-effort variable store: 64MiB.
    truncate -s 64m "$VARS_FD"
  fi
fi

TARGET_GB="${BUBBLEOS_QEMU_TARGET_GB:-8}"
TARGET_IMG="$BUILD_DIR/target_disk.img"
if [[ ! -f "$TARGET_IMG" ]]; then
  # Sparse by default; set BUBBLEOS_ALLOCATE=1 to force allocation.
  if [[ "${BUBBLEOS_ALLOCATE:-0}" == "1" ]]; then
    dd if=/dev/zero of="$TARGET_IMG" bs=1m count=$((TARGET_GB * 1024)) 2>/dev/null
  else
    truncate -s "${TARGET_GB}g" "$TARGET_IMG"
  fi
fi

MONITOR_SOCK="$BUILD_DIR/monitor.sock"
SERIAL_SOCK="$BUILD_DIR/serial.sock"
PIDFILE="$BUILD_DIR/qemu.pid"
LOGFILE="$BUILD_DIR/qemu.log"

rm -f "$MONITOR_SOCK" "$SERIAL_SOCK" "$PIDFILE" "$LOGFILE" "$BUILD_DIR/screen.ppm" "$BUILD_DIR/screen.png"

if [[ -f "$PIDFILE" ]]; then
  if kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
    kill "$(cat "$PIDFILE")" 2>/dev/null || true
  fi
  rm -f "$PIDFILE"
fi

BOOT_WAIT_S="${BUBBLEOS_QEMU_BOOT_WAIT_S:-8}"

echo "--- Starting QEMU (ARM64 UEFI) ---"
echo "Monitor socket: $MONITOR_SOCK"
echo "Target disk:    $TARGET_IMG (${TARGET_GB}GiB)"
	echo "Tip: in the BubbleOS UEFI menu, press I to install (payload disk -> target disk)."
	echo "Tip: to grab a screenshot: python3 builder/qemu_monitor.py \"$MONITOR_SOCK\" \"screendump $BUILD_DIR/screen.ppm\""
	if [[ "$DAEMON" == "1" && "$HEADLESS" == "1" ]]; then
	  echo "Tip: to watch serial: nc -U \"$SERIAL_SOCK\""
	fi
	if [[ "$VNC" == "1" ]]; then
	  VNC_ADDR="${BUBBLEOS_QEMU_VNC_ADDR:-127.0.0.1:1}"
	  echo "VNC enabled: $VNC_ADDR (TCP 5901 for :1)."
	  echo "Connect with: open \"vnc://127.0.0.1:5901\""
	fi

	if [[ "$DAEMON" == "1" && "$HEADLESS" == "0" && "$VNC" == "0" ]]; then
	  echo "Note: macOS Cocoa display does not work reliably in background mode."
	  echo "Run one of these instead:"
	  echo "  ./builder/run_qemu.sh             (foreground Cocoa window)"
	  echo "  ./builder/run_qemu.sh --vnc --daemon   (background + VNC viewer)"
	  exit 2
	fi

	ARGS=()
	ARGS+=(-machine virt,gic-version=3)
	ARGS+=(-cpu cortex-a72)
	ARGS+=(-accel hvf)
	ARGS+=(-boot order=c,menu=off)
ARGS+=(-smp 4)
ARGS+=(-m 2048)
ARGS+=(-drive "if=pflash,format=raw,readonly=on,file=$CODE_FD")
ARGS+=(-drive "if=pflash,format=raw,file=$VARS_FD")

		if [[ "$HEADLESS" == "1" ]]; then
		  ARGS+=(-display none)
		  # No GOP => kernel falls back to PL011 UART (best for terminal control)
		  if [[ "$DAEMON" == "1" ]]; then
		    ARGS+=(-serial "unix:$SERIAL_SOCK,server,nowait")
		  else
		    ARGS+=(-serial stdio)
		  fi
		else
		  # Prefer a linear framebuffer for the kernel (GOP PixelBltOnly has fb_base=0, which the kernel can't use after ExitBootServices).
		  # `ramfb` is simple and exposes a real framebuffer base address under EDK2.
		  QEMU_GPU="${BUBBLEOS_QEMU_GPU:-ramfb}"
		  if [[ "$QEMU_GPU" == "virtio" ]]; then
		    ARGS+=(-device virtio-gpu-pci)
		  else
		    ARGS+=(-device ramfb)
		  fi
		  ARGS+=(-device qemu-xhci -device usb-kbd -device usb-tablet)
		  if [[ "$VNC" == "1" ]]; then
		    ARGS+=(-display none)
		    VNC_ADDR="${BUBBLEOS_QEMU_VNC_ADDR:-127.0.0.1:1}"
		    ARGS+=(-vnc "$VNC_ADDR")
		  else
		    ARGS+=(-display cocoa,zoom-to-fit=on)
		  fi
		  if [[ "$DAEMON" == "1" ]]; then
		    # In daemon mode we still want logs and kernel UART interaction.
		    ARGS+=(-serial "unix:$SERIAL_SOCK,server,nowait")
		  else
		    ARGS+=(-serial stdio)
		  fi
		fi

ARGS+=(-netdev user,id=net0)
ARGS+=(-device virtio-net-pci,netdev=net0)

ARGS+=(-drive "if=none,file=$INSTALLER_IMG,format=raw,id=installer")
ARGS+=(-device virtio-blk-pci,drive=installer,bootindex=0)
ARGS+=(-drive "if=none,file=$PAYLOAD_IMG,format=raw,id=payload")
ARGS+=(-device virtio-blk-pci,drive=payload,bootindex=1)
ARGS+=(-drive "if=none,file=$TARGET_IMG,format=raw,id=target")
ARGS+=(-device virtio-blk-pci,drive=target,bootindex=2)

ARGS+=(-monitor "unix:$MONITOR_SOCK,server,nowait")

ARGS+=(-pidfile "$PIDFILE")

if [[ "$DAEMON" == "1" ]]; then
  # Background mode: avoid QEMU's internal -daemonize fork (crashes with Cocoa on macOS).
  # We redirect output to a logfile so the terminal doesn't get spammed.
  nohup "$QEMU_BIN" "${ARGS[@]}" >"$LOGFILE" 2>&1 &
  QPID=$!
  disown >/dev/null 2>&1 || true
  # Best-effort: if QEMU hasn't written the pidfile yet, use the shell PID.
  if [[ ! -s "$PIDFILE" ]]; then
    echo "$QPID" >"$PIDFILE"
  fi
	else
	  "$QEMU_BIN" "${ARGS[@]}"
	fi
	
	if [[ -s "$PIDFILE" ]]; then
	  echo "QEMU PID: $(cat "$PIDFILE")"
	else
	  echo "QEMU PID: (unknown)"
	fi

	if [[ "$CAPTURE" == "1" && "$HEADLESS" == "0" && "$DAEMON" == "1" && "$VNC" == "1" ]]; then
	  echo "Waiting ${BOOT_WAIT_S}s, then capturing a screenshot..."
	  sleep "$BOOT_WAIT_S"
	  python3 "$PROJECT_ROOT/builder/qemu_monitor.py" "$MONITOR_SOCK" "screendump $BUILD_DIR/screen.ppm" --wait-ms 500 >/dev/null 2>&1 || true

  if [[ -f "$BUILD_DIR/screen.ppm" ]]; then
    if command -v sips >/dev/null 2>&1; then
      sips -s format png "$BUILD_DIR/screen.ppm" --out "$BUILD_DIR/screen.png" >/dev/null 2>&1 || true
      echo "Screenshot: $BUILD_DIR/screen.png"
    else
      echo "Screenshot: $BUILD_DIR/screen.ppm"
    fi
  else
    echo "Screenshot capture failed (no PPM produced)."
  fi
fi

	if [[ -s "$PIDFILE" ]]; then
	  echo "To stop QEMU: kill $(cat "$PIDFILE")"
	else
	  echo "To stop QEMU: use Ctrl+C (foreground) or find the qemu-system-aarch64 PID."
	fi
