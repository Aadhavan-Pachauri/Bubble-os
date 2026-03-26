# BubbleOS - VMware Fusion (Apple Silicon) Setup & Testing Guide

This repo builds a **real ARM64 UEFI boot path** for a freestanding C/C++ kernel (no GRUB, no fake EFI file).

## What `./builder/run.sh` Produces
After a successful run you will have:

- `bubbleos_installer_arm64.img`: A **UEFI-bootable installer disk image** (attach as a VM hard disk).
- `bubbleos_payload_disk.img`: The **payload disk image** that the installer copies onto the target disk (also UEFI-bootable).
- `bubbleos_installer_arm64.vmdk` and `bubbleos_payload_disk.vmdk`: VMware-friendly descriptors that reference the `.img` files.
- `bubbleos_bundle_arm64.iso`: A convenience bundle ISO that contains the `.img` + `.vmdk` files and docs (not meant to be the primary boot device).

The installer is a real UEFI app (`EFI/BOOT/BOOTAA64.EFI`) that can either boot the kernel directly or do a real disk install by copying the payload disk to a target disk using UEFI Block I/O.

## VMware Fusion VM Configuration (ARM64)
1. Create a new VM:
   - Guest OS: **Other Linux ARM64** (or any “Other ARM64”).
2. Add disks (recommended to use the `.vmdk` files):
   - Disk 1 (installer boot): add `bubbleos_installer_arm64.vmdk` as a **Hard Disk**.
   - Disk 2 (payload source): add `bubbleos_payload_disk.vmdk` as a **Hard Disk**.
   - Disk 3 (target): add a new blank virtual disk (any size you want).
3. Boot order:
   - Make sure Disk 1 is first for the initial install boot.

## Running the Installer
1. Boot the VM.
2. You’ll see the **BubbleOS ARM64 UEFI** menu:
   - Press `I` to **install to disk**.
   - First pick the payload (source) disk index.
   - Then pick the target (destination) disk index (this will overwrite that disk).
3. The installer copies the payload with progress and then reboots.
4. After reboot:
   - Remove the installer disk (Disk 1) or move the installed target disk earlier in boot order.
   - You should see the kernel draw boot text via the framebuffer console.

## Tuning Image Sizes
You can change sizes (in MiB) via environment variables, or use a preset profile:

- `BASE_SYSTEM_MB` (default `256`)
- `PAYLOAD_MB` (default `1024`)
- `INSTALLER_MB` (default `1024`)
- `BUBBLEOS_PROFILE=big` (defaults: `BASE_SYSTEM_MB=2048`, `PAYLOAD_MB=8192`, plus extra “feature pack” data)

Example:
`BASE_SYSTEM_MB=512 PAYLOAD_MB=2048 ./builder/run.sh`

## Troubleshooting
- If the VM says “no bootable device”: make sure you attached `bubbleos_installer_arm64.vmdk` as a **Hard Disk** (not a CD/DVD).
- If you booted once and then see “No Media”: ensure Disk 1 or the installed target disk is still attached and first in the boot order.
