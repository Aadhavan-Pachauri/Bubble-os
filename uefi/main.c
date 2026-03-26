// BubbleOS ARM64 UEFI application:
// - Installer: copies payload parts to a target disk (real install)
// - Bootloader: loads kernel.elf, exits boot services, jumps to kernel_entry(BootInfo*)
//
// Build notes:
// - Compile with clang targeting aarch64-unknown-windows (COFF).
// - Link with lld-link as an EFI application.

#include "bootinfo.h"
#include "uefi_min.h"

// UEFI apps typically use this calling convention macro.
#define EFIAPI

static EFI_SYSTEM_TABLE* gST;
static EFI_BOOT_SERVICES* gBS;

static void put16(const CHAR16* s) {
  if (!gST || !gST->ConOut || !gST->ConOut->OutputString) return;
  gST->ConOut->OutputString(gST->ConOut, s);
}

static void putnl(void) { put16(L"\r\n"); }

static void puthex_u64(UINT64 v) {
  static const CHAR16 kHex[] = L"0123456789ABCDEF";
  CHAR16 buf[2 + 16 + 1];
  buf[0] = L'0';
  buf[1] = L'x';
  for (int i = 0; i < 16; i++) {
    int shift = (15 - i) * 4;
    buf[2 + i] = kHex[(v >> shift) & 0xF];
  }
  buf[18] = 0;
  put16(buf);
}

static void putdec_u64(UINT64 v) {
  CHAR16 buf[32];
  int n = 0;
  if (v == 0) {
    buf[n++] = L'0';
  } else {
    CHAR16 tmp[32];
    int t = 0;
    while (v > 0 && t < (int)(sizeof(tmp) / sizeof(tmp[0]))) {
      tmp[t++] = (CHAR16)(L'0' + (v % 10));
      v /= 10;
    }
    while (t > 0) buf[n++] = tmp[--t];
  }
  buf[n] = 0;
  put16(buf);
}

static EFI_STATUS read_key(EFI_INPUT_KEY* out) {
  if (!gST || !gST->ConIn || !gST->ConIn->ReadKeyStroke) return 1;
  for (;;) {
    EFI_STATUS st = gST->ConIn->ReadKeyStroke(gST->ConIn, out);
    if (st == EFI_SUCCESS) return st;
    // Busy wait; on many firmwares, ReadKeyStroke returns NOT_READY until a key is pressed.
  }
}

static EFI_STATUS read_key_timeout_ms(EFI_INPUT_KEY* out, UINTN timeout_ms) {
  if (!gST || !gST->ConIn || !gST->ConIn->ReadKeyStroke || !gBS || !gBS->Stall) return 1;
  UINTN waited = 0;
  while (waited < timeout_ms) {
    EFI_STATUS st = gST->ConIn->ReadKeyStroke(gST->ConIn, out);
    if (st == EFI_SUCCESS) return st;
    if (st != EFI_NOT_READY) return st;
    // 50ms granularity
    gBS->Stall(50 * 1000);
    waited += 50;
  }
  return EFI_NOT_READY;
}

static EFI_STATUS locate_protocol_handles(const EFI_GUID* guid, EFI_HANDLE** out_handles, UINTN* out_count) {
  *out_handles = 0;
  *out_count = 0;
  EFI_HANDLE* handles = 0;
  UINTN count = 0;
  EFI_STATUS st = gBS->LocateHandleBuffer(ByProtocol, (EFI_GUID*)guid, 0, &count, &handles);
  if (EFI_ERROR(st)) return st;
  *out_handles = handles;
  *out_count = count;
  return EFI_SUCCESS;
}

static EFI_STATUS get_file_root(EFI_HANDLE image, EFI_FILE_PROTOCOL** out_root) {
  *out_root = 0;
  // Always open the filesystem for the device we actually booted from.
  EFI_LOADED_IMAGE_PROTOCOL* loaded = 0;
  EFI_STATUS st = gBS->HandleProtocol(image, (EFI_GUID*)&EFI_LOADED_IMAGE_PROTOCOL_GUID, (void**)&loaded);
  if (EFI_ERROR(st) || !loaded) return st ? st : 1;

  EFI_SIMPLE_FILE_SYSTEM_PROTOCOL* fs = 0;
  st = gBS->HandleProtocol(loaded->DeviceHandle, (EFI_GUID*)&EFI_SIMPLE_FILE_SYSTEM_PROTOCOL_GUID, (void**)&fs);
  if (EFI_ERROR(st) || !fs) return st ? st : 1;
  return fs->OpenVolume(fs, out_root);
}

typedef struct {
  UINT64 Size;
  UINT64 FileSize;
  UINT64 PhysicalSize;
  EFI_TIME CreateTime;
  EFI_TIME LastAccessTime;
  EFI_TIME ModificationTime;
  UINT64 Attribute;
  CHAR16 FileName[1];
} EFI_FILE_INFO;

// EFI_FILE_INFO GUID: 09576e92-6d3f-11d2-8e39-00a0c969723b
static const EFI_GUID EFI_FILE_INFO_ID = {0x09576e92, 0x6d3f, 0x11d2, {0x8e, 0x39, 0x00, 0xa0, 0xc9, 0x69, 0x72, 0x3b}};

static EFI_STATUS file_size(EFI_FILE_PROTOCOL* f, UINT64* out_size) {
  *out_size = 0;
  UINTN sz = 0;
  EFI_STATUS st = f->GetInfo(f, (EFI_GUID*)&EFI_FILE_INFO_ID, &sz, 0);
  if (st != EFI_BUFFER_TOO_SMALL) return st;
  void* buf = 0;
  st = gBS->AllocatePool(EfiLoaderData, sz, &buf);
  if (EFI_ERROR(st) || !buf) return st ? st : 1;
  st = f->GetInfo(f, (EFI_GUID*)&EFI_FILE_INFO_ID, &sz, buf);
  if (!EFI_ERROR(st)) {
    EFI_FILE_INFO* info = (EFI_FILE_INFO*)buf;
    *out_size = info->FileSize;
  }
  gBS->FreePool(buf);
  return st;
}

static EFI_STATUS read_entire_file(EFI_FILE_PROTOCOL* root, const CHAR16* path, void** out_buf, UINTN* out_size) {
  *out_buf = 0;
  *out_size = 0;
  EFI_FILE_PROTOCOL* f = 0;
  EFI_STATUS st = root->Open(root, &f, path, EFI_FILE_MODE_READ, 0);
  if (EFI_ERROR(st) || !f) return st ? st : 1;

  UINT64 sz64 = 0;
  st = file_size(f, &sz64);
  if (EFI_ERROR(st)) {
    f->Close(f);
    return st;
  }

  void* buf = 0;
  st = gBS->AllocatePool(EfiLoaderData, (UINTN)sz64, &buf);
  if (EFI_ERROR(st) || !buf) {
    f->Close(f);
    return st ? st : 1;
  }

  UINTN to_read = (UINTN)sz64;
  st = f->Read(f, &to_read, buf);
  f->Close(f);
  if (EFI_ERROR(st) || to_read != (UINTN)sz64) {
    gBS->FreePool(buf);
    return st ? st : 1;
  }

  *out_buf = buf;
  *out_size = (UINTN)sz64;
  return EFI_SUCCESS;
}

// Minimal ELF64 loader (AArch64): supports PT_LOAD only.
typedef struct {
  unsigned char e_ident[16];
  UINT16 e_type;
  UINT16 e_machine;
  UINT32 e_version;
  UINT64 e_entry;
  UINT64 e_phoff;
  UINT64 e_shoff;
  UINT32 e_flags;
  UINT16 e_ehsize;
  UINT16 e_phentsize;
  UINT16 e_phnum;
  UINT16 e_shentsize;
  UINT16 e_shnum;
  UINT16 e_shstrndx;
} Elf64_Ehdr;

typedef struct {
  UINT32 p_type;
  UINT32 p_flags;
  UINT64 p_offset;
  UINT64 p_vaddr;
  UINT64 p_paddr;
  UINT64 p_filesz;
  UINT64 p_memsz;
  UINT64 p_align;
} Elf64_Phdr;

#define PT_LOAD 1
#define PF_X 0x1

static int is_elf64(const void* buf, UINTN size) {
  if (size < sizeof(Elf64_Ehdr)) return 0;
  const Elf64_Ehdr* eh = (const Elf64_Ehdr*)buf;
  return (eh->e_ident[0] == 0x7F && eh->e_ident[1] == 'E' && eh->e_ident[2] == 'L' && eh->e_ident[3] == 'F' &&
          eh->e_ident[4] == 2 /* ELFCLASS64 */);
}

static void memzero(void* p, UINTN n) {
  UINT8* b = (UINT8*)p;
  for (UINTN i = 0; i < n; i++) b[i] = 0;
}

static void memcpy8(void* dst, const void* src, UINTN n) {
  UINT8* d = (UINT8*)dst;
  const UINT8* s = (const UINT8*)src;
  for (UINTN i = 0; i < n; i++) d[i] = s[i];
}

static EFI_STATUS load_kernel_elf(const void* buf, UINTN size, UINT64* out_entry) {
  *out_entry = 0;
  if (!is_elf64(buf, size)) return 1;
  const Elf64_Ehdr* eh = (const Elf64_Ehdr*)buf;
  if (eh->e_phoff == 0 || eh->e_phentsize != sizeof(Elf64_Phdr)) return 1;
  if (eh->e_phoff + (UINT64)eh->e_phnum * sizeof(Elf64_Phdr) > (UINT64)size) return 1;

  const Elf64_Phdr* ph = (const Elf64_Phdr*)((const UINT8*)buf + (UINTN)eh->e_phoff);

  // Reserve one executable region for the whole kernel image.
  // On systems with strict NX (like QEMU+EDK2), jumping into unallocated RAM can fault.
  UINT64 min_base = 0;
  UINT64 max_end = 0;
  int any = 0;
  for (UINT16 i = 0; i < eh->e_phnum; i++) {
    if (ph[i].p_type != PT_LOAD) continue;
    if (ph[i].p_offset + ph[i].p_filesz > (UINT64)size) return 1;
    UINT64 dst = ph[i].p_paddr ? ph[i].p_paddr : ph[i].p_vaddr;
    if (dst == 0) return 1;
    UINT64 seg_base = dst & ~(EFI_PAGE_SIZE - 1);
    UINT64 seg_end = (dst + ph[i].p_memsz + (EFI_PAGE_SIZE - 1)) & ~(EFI_PAGE_SIZE - 1);
    if (!any) {
      min_base = seg_base;
      max_end = seg_end;
      any = 1;
    } else {
      if (seg_base < min_base) min_base = seg_base;
      if (seg_end > max_end) max_end = seg_end;
    }
  }
  if (!any) return 1;

  UINTN pages = (UINTN)((max_end - min_base) / EFI_PAGE_SIZE);
  UINT64 req = min_base;
  EFI_STATUS rst = gBS->AllocatePages(AllocateAddress, EfiLoaderCode, pages, &req);
  if (EFI_ERROR(rst)) return rst;

  for (UINT16 i = 0; i < eh->e_phnum; i++) {
    if (ph[i].p_type != PT_LOAD) continue;
    if (ph[i].p_offset + ph[i].p_filesz > (UINT64)size) return 1;

    // Load to physical address specified by the linker script.
    UINT64 dst = ph[i].p_paddr ? ph[i].p_paddr : ph[i].p_vaddr;
    if (dst == 0) return 1;

    void* dstp = (void*)(UINTN)dst;
    const void* srcp = (const UINT8*)buf + (UINTN)ph[i].p_offset;
    memcpy8(dstp, srcp, (UINTN)ph[i].p_filesz);
    if (ph[i].p_memsz > ph[i].p_filesz) {
      memzero((UINT8*)dstp + (UINTN)ph[i].p_filesz, (UINTN)(ph[i].p_memsz - ph[i].p_filesz));
    }
  }

  *out_entry = eh->e_entry;
  return EFI_SUCCESS;
}

static EFI_STATUS get_gop(BootInfo* bi) {
  bi->fb_base = 0;
  bi->fb_width = 0;
  bi->fb_height = 0;
  bi->fb_pixels_per_scanline = 0;
  bi->fb_pixel_format = 0;

  EFI_GRAPHICS_OUTPUT_PROTOCOL* gop = 0;
  // Prefer the GOP attached to the console output handle (more deterministic in QEMU).
  EFI_STATUS st = EFI_NOT_FOUND;
  if (gST && gBS && gST->ConsoleOutHandle) {
    st = gBS->HandleProtocol(gST->ConsoleOutHandle, (EFI_GUID*)&EFI_GRAPHICS_OUTPUT_PROTOCOL_GUID, (void**)&gop);
  }
  if (EFI_ERROR(st) || !gop) {
    EFI_HANDLE* handles = 0;
    UINTN count = 0;
    st = locate_protocol_handles(&EFI_GRAPHICS_OUTPUT_PROTOCOL_GUID, &handles, &count);
    if (EFI_ERROR(st) || count == 0) return st ? st : 1;
    st = gBS->HandleProtocol(handles[0], (EFI_GUID*)&EFI_GRAPHICS_OUTPUT_PROTOCOL_GUID, (void**)&gop);
  }
  if (EFI_ERROR(st) || !gop || !gop->Mode || !gop->Mode->Info) return st ? st : 1;

  bi->fb_base = gop->Mode->FrameBufferBase;
  bi->fb_width = gop->Mode->Info->HorizontalResolution;
  bi->fb_height = gop->Mode->Info->VerticalResolution;
  bi->fb_pixels_per_scanline = gop->Mode->Info->PixelsPerScanLine;
  bi->fb_pixel_format = gop->Mode->Info->PixelFormat;
  return EFI_SUCCESS;
}

static EFI_STATUS exit_boot_services(EFI_HANDLE image, BootInfo* bi) {
  // Standard ExitBootServices flow: memory map can change between calls, so retry a few times.
  for (int attempt = 0; attempt < 4; attempt++) {
    UINTN mmap_size = 0;
    UINTN map_key = 0;
    UINTN desc_size = 0;
    UINT32 desc_ver = 0;
    EFI_STATUS st = gBS->GetMemoryMap(&mmap_size, 0, &map_key, &desc_size, &desc_ver);
    if (st != EFI_BUFFER_TOO_SMALL) return st;

    // Add slack for allocations between calls.
    mmap_size += desc_size * 64;
    EFI_MEMORY_DESCRIPTOR* mmap = 0;
    st = gBS->AllocatePool(EfiLoaderData, mmap_size, (void**)&mmap);
    if (EFI_ERROR(st) || !mmap) return st ? st : 1;

    st = gBS->GetMemoryMap(&mmap_size, mmap, &map_key, &desc_size, &desc_ver);
    if (EFI_ERROR(st)) return st;

    bi->mmap_ptr = (UINT64)(UINTN)mmap;
    bi->mmap_size = (UINT64)mmap_size;
    bi->mmap_desc_size = (UINT64)desc_size;
    bi->mmap_desc_version = desc_ver;

    st = gBS->ExitBootServices(image, map_key);
    if (!EFI_ERROR(st)) return EFI_SUCCESS;

    // If this failed, firmware expects us to retry with a fresh memory map.
    // Free our previous allocation to avoid leaking loader memory.
    gBS->FreePool(mmap);
    if (st != EFI_INVALID_PARAMETER) return st;
  }
  return EFI_INVALID_PARAMETER;
}

static EFI_STATUS boot_kernel(EFI_HANDLE image) {
  put16(L"BubbleOS UEFI: boot mode");
  putnl();

  EFI_FILE_PROTOCOL* root = 0;
  EFI_STATUS st = get_file_root(image, &root);
  if (EFI_ERROR(st) || !root) {
    put16(L"Unable to open filesystem.");
    putnl();
    return st ? st : 1;
  }

  void* kbuf = 0;
  UINTN ksz = 0;
  // Important: EFI_FILE_PROTOCOL->Open treats paths as relative to the directory handle.
  // Some firmwares return EFI_NOT_FOUND if you pass an absolute path (leading '\') on the volume root handle.
  const CHAR16* kpaths[] = {
      L"kernel.elf",
      L"\\kernel.elf",
      L"EFI\\BOOT\\kernel.elf",
      L"\\EFI\\BOOT\\kernel.elf",
  };
  for (UINTN i = 0; i < (sizeof(kpaths) / sizeof(kpaths[0])); i++) {
    st = read_entire_file(root, kpaths[i], &kbuf, &ksz);
    if (!EFI_ERROR(st)) break;
  }
  if (EFI_ERROR(st)) {
    put16(L"kernel.elf not found. Tried: kernel.elf, EFI\\BOOT\\kernel.elf");
    putnl();
    put16(L"Last EFI_STATUS=");
    puthex_u64((UINT64)st);
    putnl();
    return st;
  }

  BootInfo bi;
  memzero(&bi, sizeof(bi));
  bi.version = 1;
  (void)get_gop(&bi);
  put16(L"GOP fb_base=");
  puthex_u64(bi.fb_base);
  put16(L" w=");
  putdec_u64(bi.fb_width);
  put16(L" h=");
  putdec_u64(bi.fb_height);
  put16(L" ppsl=");
  putdec_u64(bi.fb_pixels_per_scanline);
  put16(L" fmt=");
  putdec_u64(bi.fb_pixel_format);
  putnl();

  put16(L"Loading kernel ELF... entry=");
  UINT64 entry = 0;
  st = load_kernel_elf(kbuf, ksz, &entry);
  if (EFI_ERROR(st) || entry == 0) {
    put16(L"failed.");
    putnl();
    return st ? st : 1;
  }
  puthex_u64(entry);
  putnl();

  put16(L"Initializing HID v8 (stall 500ms)...");
  putnl();
  gBS->Stall(500 * 1000); 

  // Pass the UEFI System Table to the kernel so it can use native mouse/keyboard
  bi.efi_system_table = (UINT64)gST;

  // We are NOT exiting boot services! This allows us to use native QEMU
  // virtio/usb drivers provided by the UEFI firmware.
  // st = exit_boot_services(image, &bi);

  // Jump to kernel entry.
  typedef void (*kernel_entry_t)(BootInfo* bi) EFIAPI;
  kernel_entry_t kentry = (kernel_entry_t)(UINTN)entry;
  kentry(&bi);

  return EFI_SUCCESS;
}

static EFI_STATUS installer_mode(EFI_HANDLE image) {
  put16(L"BubbleOS UEFI: installer mode");
  putnl();
  put16(L"Attach 3 disks to the VM:");
  putnl();
  put16(L"  1) Installer disk (booted)");
  putnl();
  put16(L"  2) Payload disk (bubbleos_payload_disk.vmdk)");
  putnl();
  put16(L"  3) Target disk (blank, will be overwritten)");
  putnl();
  putnl();

  // Identify the device we booted from so we can avoid overwriting the installer disk by accident.
  EFI_LOADED_IMAGE_PROTOCOL* loaded = 0;
  EFI_STATUS st = gBS->HandleProtocol(image, (EFI_GUID*)&EFI_LOADED_IMAGE_PROTOCOL_GUID, (void**)&loaded);
  EFI_HANDLE boot_device = loaded ? loaded->DeviceHandle : 0;

  EFI_HANDLE* handles = 0;
  UINTN count = 0;
  st = locate_protocol_handles(&EFI_BLOCK_IO_PROTOCOL_GUID, &handles, &count);
  if (EFI_ERROR(st) || count == 0) {
    put16(L"No Block I/O devices found.");
    putnl();
    return st ? st : 1;
  }

  // List candidates (whole disks only, excluding the installer boot disk).
  UINTN shown = 0;
  for (UINTN i = 0; i < count; i++) {
    if (boot_device && handles[i] == boot_device) continue;
    EFI_BLOCK_IO_PROTOCOL* bio = 0;
    st = gBS->HandleProtocol(handles[i], (EFI_GUID*)&EFI_BLOCK_IO_PROTOCOL_GUID, (void**)&bio);
    if (EFI_ERROR(st) || !bio || !bio->Media) continue;
    if (!bio->Media->MediaPresent) continue;
    if (bio->Media->ReadOnly) continue;
    if (bio->Media->LogicalPartition) continue;  // choose whole disks only

    UINT64 bytes = (UINT64)(bio->Media->LastBlock + 1) * (UINT64)bio->Media->BlockSize;
    put16(L"[");
    putdec_u64((UINT64)shown);
    put16(L"] size=");
    putdec_u64(bytes / (1024ULL * 1024ULL));
    put16(L" MiB  blocks=");
    putdec_u64((UINT64)(bio->Media->LastBlock + 1));
    putnl();
    shown++;
  }

  if (shown == 0) {
    put16(L"No writable whole disks detected.");
    putnl();
    return 1;
  }

  putnl();
  put16(L"Select PAYLOAD (source) disk index (0-9), or ESC to cancel:");
  putnl();

  EFI_INPUT_KEY key;
  read_key(&key);
  if (key.ScanCode == 0x17 /* ESC */) return 1;
  if (key.UnicodeChar < L'0' || key.UnicodeChar > L'9') return 1;
  UINTN payload_choice = (UINTN)(key.UnicodeChar - L'0');

  put16(L"Select TARGET (destination) disk index (0-9), or ESC to cancel:");
  putnl();
  read_key(&key);
  if (key.ScanCode == 0x17 /* ESC */) return 1;
  if (key.UnicodeChar < L'0' || key.UnicodeChar > L'9') return 1;
  UINTN target_choice = (UINTN)(key.UnicodeChar - L'0');
  if (payload_choice == target_choice) {
    put16(L"Payload and target cannot be the same disk.");
    putnl();
    return 1;
  }

  // Resolve indices to BlockIO protocols (same filter as listing).
  UINTN idx = 0;
  EFI_BLOCK_IO_PROTOCOL* payload = 0;
  EFI_BLOCK_IO_PROTOCOL* target = 0;
  for (UINTN i = 0; i < count; i++) {
    if (boot_device && handles[i] == boot_device) continue;
    EFI_BLOCK_IO_PROTOCOL* bio = 0;
    st = gBS->HandleProtocol(handles[i], (EFI_GUID*)&EFI_BLOCK_IO_PROTOCOL_GUID, (void**)&bio);
    if (EFI_ERROR(st) || !bio || !bio->Media) continue;
    if (!bio->Media->MediaPresent) continue;
    if (bio->Media->ReadOnly) continue;
    if (bio->Media->LogicalPartition) continue;
    if (idx == payload_choice) payload = bio;
    if (idx == target_choice) target = bio;
    if (payload && target) break;
    idx++;
  }

  if (!payload || !target) {
    put16(L"Invalid selection.");
    putnl();
    return 1;
  }

  if (payload->Media->BlockSize != target->Media->BlockSize) {
    put16(L"BlockSize mismatch between payload and target.");
    putnl();
    return 1;
  }

  put16(L"Copying payload disk -> target disk...");
  putnl();

  UINT64 src_blocks = (UINT64)(payload->Media->LastBlock + 1);
  UINT64 dst_blocks = (UINT64)(target->Media->LastBlock + 1);
  UINT64 blocks = src_blocks < dst_blocks ? src_blocks : dst_blocks;
  UINTN bs = payload->Media->BlockSize;

  UINTN buf_size = 1024 * 1024;
  if (buf_size % bs != 0) buf_size = bs * 128;
  void* buf = 0;
  st = gBS->AllocatePool(EfiLoaderData, buf_size, &buf);
  if (EFI_ERROR(st) || !buf) return st ? st : 1;

  UINT64 lba = 0;
  UINT64 copied = 0;
  while (lba < blocks) {
    UINT64 left = blocks - lba;
    UINTN chunk_blocks = (UINTN)(left > (UINT64)(buf_size / bs) ? (buf_size / bs) : left);
    UINTN chunk_bytes = chunk_blocks * bs;

    st = payload->ReadBlocks(payload, payload->Media->MediaId, lba, chunk_bytes, buf);
    if (EFI_ERROR(st)) break;
    st = target->WriteBlocks(target, target->Media->MediaId, lba, chunk_bytes, buf);
    if (EFI_ERROR(st)) break;

    lba += chunk_blocks;
    copied += chunk_bytes;
    if ((copied % (256ULL * 1024ULL * 1024ULL)) < (UINT64)chunk_bytes) {
      put16(L"Copied ");
      putdec_u64(copied / (1024ULL * 1024ULL));
      put16(L" MiB");
      putnl();
    }
  }

  gBS->FreePool(buf);
  if (EFI_ERROR(st)) {
    put16(L"Copy failed.");
    putnl();
    return st;
  }

  put16(L"Install complete. Rebooting...");
  putnl();
  gST->RuntimeServices->ResetSystem(EfiResetCold, EFI_SUCCESS, 0, 0);
  return EFI_SUCCESS;
}

EFI_STATUS EFIAPI efi_main(EFI_HANDLE ImageHandle, EFI_SYSTEM_TABLE* SystemTable) {
  gST = SystemTable;
  gBS = SystemTable->BootServices;

  put16(L"BubbleOS ARM64 UEFI");
  putnl();
  put16(L"[B] Boot BubbleOS");
  putnl();
  put16(L"[I] Install to disk");
  putnl();

  EFI_INPUT_KEY key;
  // Headless/QEMU-friendly: if no key is pressed, auto-boot after a short timeout.
  EFI_STATUS st = read_key_timeout_ms(&key, 2500);
  if (st == EFI_SUCCESS) {
    if (key.UnicodeChar == L'i' || key.UnicodeChar == L'I') {
      return installer_mode(ImageHandle);
    }
    return boot_kernel(ImageHandle);
  }
  put16(L"(auto boot)");
  putnl();
  return boot_kernel(ImageHandle);
}
