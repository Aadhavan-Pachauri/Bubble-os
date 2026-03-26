#pragma once

#include "../bubble_types.hpp"

// Minimal C++ definitions for the UEFI protocols we need for native input.
// This matches standard UEFI 2.x specifications.

namespace BubbleOS {

    struct EFI_INPUT_KEY {
        uint16_t ScanCode;
        uint16_t UnicodeChar;
    };

    struct EFI_SIMPLE_TEXT_INPUT_PROTOCOL {
        void* Reset;
        uint64_t (*ReadKeyStroke)(EFI_SIMPLE_TEXT_INPUT_PROTOCOL* This, EFI_INPUT_KEY* Key);
        void* WaitForKey;
    };

    struct EFI_SIMPLE_POINTER_STATE {
        int32_t RelativeMovementX;
        int32_t RelativeMovementY;
        int32_t RelativeMovementZ;
        uint8_t LeftButton;
        uint8_t RightButton;
    };

    struct EFI_SIMPLE_POINTER_PROTOCOL {
        uint64_t (*Reset)(EFI_SIMPLE_POINTER_PROTOCOL* This, uint8_t ExtendedVerification);
        uint64_t (*GetState)(EFI_SIMPLE_POINTER_PROTOCOL* This, EFI_SIMPLE_POINTER_STATE* State);
        void* WaitForInput;
        void* Mode;
    };

    struct EFI_ABSOLUTE_POINTER_MODE {
        uint64_t AbsoluteMinX;
        uint64_t AbsoluteMinY;
        uint64_t AbsoluteMinZ;
        uint64_t AbsoluteMaxX;
        uint64_t AbsoluteMaxY;
        uint64_t AbsoluteMaxZ;
        uint32_t Attributes;
    };

    struct EFI_ABSOLUTE_POINTER_STATE {
        uint64_t CurrentX;
        uint64_t CurrentY;
        uint64_t CurrentZ;
        uint32_t ActiveButtons;
    };

    struct EFI_ABSOLUTE_POINTER_PROTOCOL {
        uint64_t (*Reset)(EFI_ABSOLUTE_POINTER_PROTOCOL* This, uint8_t ExtendedVerification);
        uint64_t (*GetState)(EFI_ABSOLUTE_POINTER_PROTOCOL* This, EFI_ABSOLUTE_POINTER_STATE* State);
        void* WaitForInput;
        EFI_ABSOLUTE_POINTER_MODE* Mode;
    };

    struct EFI_GUID {
        uint32_t Data1;
        uint16_t Data2;
        uint16_t Data3;
        uint8_t Data4[8];
    };

    struct EFI_BOOT_SERVICES {
        char Header[24];
        void* RaiseTPL;           // 1
        void* RestoreTPL;         // 2
        void* AllocatePages;      // 3
        void* FreePages;          // 4
        void* GetMemoryMap;       // 5
        void* AllocatePool;       // 6
        void* FreePool;           // 7
        void* CreateEvent;        // 8
        void* SetTimer;           // 9
        void* WaitForEvent;       // 10
        void* SignalEvent;        // 11
        void* CloseEvent;         // 12
        void* CheckEvent;         // 13
        void* InstallProtocolInterface;   // 14
        void* ReinstallProtocolInterface; // 15
        void* UninstallProtocolInterface; // 16
        void* HandleProtocol;             // 17
        void* Reserved;                   // 18
        void* RegisterProtocolNotify;     // 19
        void* LocateHandle;               // 20
        void* LocateDevicePath;           // 21
        void* InstallConfigurationTable;  // 22
        void* LoadImage;                  // 23
        void* StartImage;                 // 24
        void* Exit;                       // 25
        void* UnloadImage;                // 26
        void* ExitBootServices;           // 27
        void* GetNextMonotonicCount;      // 28
        void* Stall;                      // 29
        void* SetWatchdogTimer;           // 30
        void* ConnectController;          // 31
        void* DisconnectController;       // 32
        void* OpenProtocol;               // 33
        void* CloseProtocol;              // 34
        void* OpenProtocolInformation;    // 35
        void* ProtocolsPerHandle;         // 36
        void* LocateHandleBuffer;         // 37
        uint64_t (*LocateProtocol)(EFI_GUID* Protocol, void* Registration, void** Interface); // 38
        void* InstallMultipleProtocolInterfaces;
        void* UninstallMultipleProtocolInterfaces;
        void* CalculateCrc32;
        void* CopyMem;
        void* SetMem;
        void* CreateEventEx;
    };

    struct EFI_SYSTEM_TABLE {
        char Header[24];
        uint16_t* FirmwareVendor;
        uint32_t FirmwareRevision;
        void* ConsoleInHandle;
        EFI_SIMPLE_TEXT_INPUT_PROTOCOL* ConIn;
        void* ConsoleOutHandle;
        void* ConOut;
        void* StandardErrorHandle;
        void* StdErr;
        void* RuntimeServices;
        EFI_BOOT_SERVICES* BootServices;
    };

}
