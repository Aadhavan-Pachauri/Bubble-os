# BubbleOS on QEMU (Apple Silicon, ARM64 UEFI)

This repo ships a real ARM64 UEFI app (`BOOTAA64.EFI`) plus an ARM64 freestanding kernel (`kernel.elf`).
The recommended local loop is QEMU with EDK2 firmware.

## One Command

```bash
./builder/run_qemu.sh
```

This will:
1. Build UI (`bubbleos node/`) and generate the C++ UI bundle.
2. Build `kernel/bin/kernel.elf`.
3. Build `iso/EFI/BOOT/BOOTAA64.EFI`.
4. Build `bubbleos_installer_arm64.img` + `bubbleos_payload_disk.img`.
5. Boot QEMU with three attached disks:
   - Installer (boot)
   - Payload (source)
   - Target (destination, persistent)

## If You See The Gray EDK2 Screen

Some EDK2 builds land on the setup "Front Page". To continue:
1. Select **Continue** and press **Enter**.
2. If you still don't boot BubbleOS, go to **Boot Manager** and choose **UEFI Shell**.

In the UEFI shell, the disk images include a `startup.nsh` that will run BubbleOS automatically.
If it doesn't auto-run, you can type:

```text
fs0:
startup.nsh
```

If you keep seeing the gray screen every run, reset (or persist) the UEFI vars:

```bash
# Reset NVRAM (forces EDK2 to re-initialize)
BUBBLEOS_QEMU_RESET_VARS=1 ./builder/run_qemu.sh
```

## Installer Flow (Real Disk Copy)

In the BubbleOS UEFI app menu:
- Press `I` to install.
- Pick the **payload disk index** (source) and the **target disk index** (destination).
- Wait for the copy to finish and reboot.

After reboot:
- Boot from the **target disk**.

## Useful Flags

```bash
./builder/run_qemu.sh --headless
```

Runs without a GUI window.

```bash
./builder/run_qemu.sh --vnc --daemon
```

Runs in the background and exposes a VNC display (recommended if you want "view + interact" while keeping your terminal free).

```bash
BUBBLEOS_PROFILE=big BUBBLEOS_ALLOCATE=1 ./builder/run.sh
```

Builds multi-GB images that occupy real disk space (slower, but "feels" like a real OS installer).
