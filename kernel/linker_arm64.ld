ENTRY(_start)

SECTIONS {
    /* ARM64 (AArch64) entry address (QEMU virt or VMware) */
    . = 0x40000000;

    .text : {
        *(.text)
    }

    .rodata : {
        *(.rodata)
    }

    .data : {
        *(.data)
    }

    .bss : {
        bss_start = .;
        *(.bss)
        *(COMMON)
        bss_end = .;
    }

    .stack : {
        *(.stack)
    }
}
