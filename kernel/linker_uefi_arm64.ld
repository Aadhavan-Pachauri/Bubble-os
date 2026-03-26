ENTRY(kernel_entry)

SECTIONS {
    /* Chosen to be typically free in VM firmware memory maps for early prototypes. */
    /* QEMU+EDK2 often reserves the very beginning of RAM; shift up a bit. */
    . = 0x40200000;

    .text : ALIGN(16) {
        *(.text*)
    }

    .rodata : ALIGN(16) {
        *(.rodata*)
    }

    .data : ALIGN(16) {
        *(.data*)
    }

    .bss : ALIGN(16) {
        __bss_start = .;
        *(.bss*)
        *(COMMON)
        __bss_end = .;
    }
}
