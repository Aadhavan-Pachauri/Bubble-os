// Bubble OS ARM64 (AArch64) Startup
// Targeted for QEMU virt or VMware ARM64

.section .text
.global _start
.extern kernel_main

_start:
    // Read CPU ID
    mrs x0, mpidr_el1
    and x0, x0, #0xFF
    cbz x0, master_cpu
    
    // Non-master CPUs spin for now
park:
    wfe
    b park

master_cpu:
    // Setup stack
    ldr x0, =stack_top
    mov sp, x0

    // Zero out BSS
    ldr x0, =bss_start
    ldr x1, =bss_end
bss_loop:
    cmp x0, x1
    b.ge bss_done
    str xzr, [x0], #8
    b bss_loop

bss_done:
    // Jump to C++ kernel entry
    bl kernel_main

    // Halt if kernel returns
halt:
    wfi
    b halt

.section .bss
.align 16
bss_start:
    .space 0x1000 // Just a placeholder
bss_end:

.section .stack
.align 16
stack_bottom:
    .space 0x4000 // 16 KB stack
stack_top:
