#pragma once

// Minimal freestanding type definitions for the BubbleOS kernel.
// We intentionally avoid libc/libc++ headers for the kernel build.

typedef unsigned char uint8_t;
typedef unsigned short uint16_t;
typedef unsigned int uint32_t;
typedef int int32_t;
typedef unsigned long long uint64_t;
typedef long long int64_t;

typedef unsigned long size_t;
typedef long ptrdiff_t;
typedef unsigned long uintptr_t;

