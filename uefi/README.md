# BubbleOS UEFI (ARM64)

This directory contains the BubbleOS ARM64 UEFI application that serves as:

1. **Installer**: Copies the BubbleOS payload image to a target disk (real install).
2. **Bootloader**: Loads `kernel.elf`, exits UEFI boot services, and jumps into the kernel.

It is built as a PE/COFF ARM64 UEFI application output to:

`iso/EFI/BOOT/BOOTAA64.EFI`

Tooling expectation (macOS):
- LLVM + LLD (Homebrew `llvm`) to provide `clang`, `lld-link`, and `ld.lld`.

