#!/usr/bin/env python3
"""
Tiny QEMU monitor client for unix sockets.

Examples:
  python3 builder/qemu_monitor.py build/qemu/monitor.sock "info block"
  python3 builder/qemu_monitor.py build/qemu/monitor.sock "screendump build/qemu/screen.ppm"
  python3 builder/qemu_monitor.py build/qemu/monitor.sock "sendkey esc"
"""

import argparse
import socket
import sys
import time


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("socket_path", help="Path to QEMU monitor unix socket")
    ap.add_argument("command", help="Human monitor command to send (quoted)")
    ap.add_argument("--wait-ms", type=int, default=200, help="Time to wait for output (default: 200ms)")
    args = ap.parse_args()

    s = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    try:
        s.connect(args.socket_path)
    except OSError as e:
        sys.stderr.write(f"Failed to connect to monitor socket: {e}\n")
        return 2

    s.settimeout(1.0)
    # Read greeting/prompt (best-effort).
    try:
        s.recv(4096)
    except Exception:
        pass

    cmd = (args.command.strip() + "\n").encode("utf-8", errors="ignore")
    s.sendall(cmd)

    time.sleep(max(0.0, args.wait_ms / 1000.0))
    out = b""
    try:
        while True:
            chunk = s.recv(8192)
            if not chunk:
                break
            out += chunk
            if out.endswith(b"(qemu) "):
                break
    except Exception:
        pass
    finally:
        try:
            s.close()
        except Exception:
            pass

    if out:
        sys.stdout.write(out.decode("utf-8", errors="ignore"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

