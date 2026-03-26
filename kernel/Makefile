# Bubble OS Kernel Makefile
# Revolutionary Build System

CC = i686-elf-gcc
CXX = i686-elf-g++
AS = nasm
LD = i686-elf-ld

CFLAGS = -ffreestanding -O2 -Wall -Wextra -fno-exceptions -fno-rtti -Iinclude
CXXFLAGS = -ffreestanding -O2 -Wall -Wextra -fno-exceptions -fno-rtti -Iinclude
ASFLAGS = -f elf32
LDFLAGS = -T linker.ld -nostdlib

SRC_DIR = src
OBJ_DIR = obj
BIN_DIR = bin

ASM_SOURCES = $(SRC_DIR)/boot/boot.asm
CPP_SOURCES = $(SRC_DIR)/kernel.cpp \
              $(SRC_DIR)/drivers/vga.cpp \
              $(SRC_DIR)/memory/manager.cpp \
              $(SRC_DIR)/scheduler/scheduler.cpp \
              $(SRC_DIR)/hal/hal.cpp \
              $(SRC_DIR)/ui/compositor.cpp \
              $(SRC_DIR)/compatibility/runtime.cpp

OBJECTS = $(OBJ_DIR)/boot.o \
          $(OBJ_DIR)/kernel.o \
          $(OBJ_DIR)/vga.o \
          $(OBJ_DIR)/manager.o \
          $(OBJ_DIR)/scheduler.o \
          $(OBJ_DIR)/hal.o \
          $(OBJ_DIR)/compositor.o \
          $(OBJ_DIR)/runtime.o

KERNEL_BIN = $(BIN_DIR)/kernel.bin

all: $(KERNEL_BIN)

$(KERNEL_BIN): $(OBJECTS)
	mkdir -p $(BIN_DIR)
	$(LD) $(LDFLAGS) -o $@ $^

$(OBJ_DIR)/boot.o: $(SRC_DIR)/boot/boot.asm
	mkdir -p $(OBJ_DIR)
	$(AS) $(ASFLAGS) $< -o $@

$(OBJ_DIR)/kernel.o: $(SRC_DIR)/kernel.cpp
	mkdir -p $(OBJ_DIR)
	$(CXX) $(CXXFLAGS) -c $< -o $@

$(OBJ_DIR)/vga.o: $(SRC_DIR)/drivers/vga.cpp
	mkdir -p $(OBJ_DIR)
	$(CXX) $(CXXFLAGS) -c $< -o $@

$(OBJ_DIR)/manager.o: $(SRC_DIR)/memory/manager.cpp
	mkdir -p $(OBJ_DIR)
	$(CXX) $(CXXFLAGS) -c $< -o $@

$(OBJ_DIR)/scheduler.o: $(SRC_DIR)/scheduler/scheduler.cpp
	mkdir -p $(OBJ_DIR)
	$(CXX) $(CXXFLAGS) -c $< -o $@

$(OBJ_DIR)/hal.o: $(SRC_DIR)/hal/hal.cpp
	mkdir -p $(OBJ_DIR)
	$(CXX) $(CXXFLAGS) -c $< -o $@

$(OBJ_DIR)/compositor.o: $(SRC_DIR)/ui/compositor.cpp
	mkdir -p $(OBJ_DIR)
	$(CXX) $(CXXFLAGS) -c $< -o $@

$(OBJ_DIR)/runtime.o: $(SRC_DIR)/compatibility/runtime.cpp
	mkdir -p $(OBJ_DIR)
	$(CXX) $(CXXFLAGS) -c $< -o $@

clean:
	rm -rf $(OBJ_DIR) $(BIN_DIR)
