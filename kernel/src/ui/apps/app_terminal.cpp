#include "ui/app.hpp"
#include "drivers/framebuffer.hpp"

namespace BubbleOS::UI::Apps {

    class AppTerminal : public UIApp {
    public:
        const char* Title() const override { return "Terminal"; }
        int DefaultWidth() override { return 500; }
        int DefaultHeight() override { return 350; }

        AppTerminal() {
            Clear();
        }

        void Draw(int x, int y, int w, int h) override {
            Drivers::Framebuffer::FillRect(x, y, w, h, 0x0D1117); // Dark BG
            
            int textY = y + 10;
            for (int i = 0; i < MAX_LINES; i++) {
                if (lines[i][0] != 0) {
                    Drivers::Framebuffer::DrawTextScaled(x + 10, textY, lines[i], 0x58A6FF, 2); // Blue text
                }
                textY += 20;
            }

            // Draw current prompt
            Drivers::Framebuffer::DrawTextScaled(x + 10, textY, ">", 0x3FB950, 2); // Green prompt
            Drivers::Framebuffer::DrawTextScaled(x + 30, textY, currentLine, 0xFFFFFF, 2); // White input
            
            // Blinking cursor
            s_frame++;
            if ((s_frame / 30) % 2 == 0) {
                int len = 0; while (currentLine[len]) len++;
                Drivers::Framebuffer::FillRect(x + 30 + len * 16, textY, 10, 16, 0xFFFFFF);
            }
        }

        void HandleInput(const InputEvent& event) override {
            if (event.type == KeyEvent::Char) {
                if (cursorIdx < MAX_COLS - 2) {
                    currentLine[cursorIdx++] = event.character;
                    currentLine[cursorIdx] = 0;
                }
            } else if (event.type == KeyEvent::Backspace) {
                if (cursorIdx > 0) {
                    currentLine[--cursorIdx] = 0;
                }
            } else if (event.type == KeyEvent::Enter) {
                // Echo command
                char buf[MAX_COLS];
                buf[0] = '>'; buf[1] = ' '; buf[2] = 0;
                int b = 2, c = 0;
                while (currentLine[c]) buf[b++] = currentLine[c++];
                buf[b] = 0;
                PrintLine(buf);

                // Process command
                ProcessCommand(currentLine);

                // Reset
                cursorIdx = 0;
                currentLine[0] = 0;
            }
        }

    private:
        static const int MAX_LINES = 15;
        static const int MAX_COLS = 60;
        char lines[MAX_LINES][MAX_COLS];
        char currentLine[MAX_COLS];
        int cursorIdx = 0;
        uint32_t s_frame = 0;

        void Clear() {
            for (int i = 0; i < MAX_LINES; i++) lines[i][0] = 0;
            cursorIdx = 0;
            currentLine[0] = 0;
        }

        void PrintLine(const char* s) {
            // Scroll up
            for (int i = 0; i < MAX_LINES - 1; i++) {
                int j = 0;
                while (lines[i+1][j]) { lines[i][j] = lines[i+1][j]; j++; }
                lines[i][j] = 0;
            }
            // Insert at bottom
            int c = 0;
            while (s[c] && c < MAX_COLS - 1) {
                lines[MAX_LINES - 1][c] = s[c];
                c++;
            }
            lines[MAX_LINES - 1][c] = 0;
        }

        void ProcessCommand(const char* cmd) {
            auto streq = [](const char* a, const char* b) -> bool {
                int i = 0;
                while (a[i] && b[i]) { if (a[i] != b[i]) return false; i++; }
                return a[i] == b[i];
            };

            if (streq(cmd, "help")) {
                PrintLine("Commands:");
                PrintLine("  help, clear, uname, echo, ls");
            } else if (streq(cmd, "clear")) {
                Clear();
            } else if (streq(cmd, "uname")) {
                PrintLine("BubbleOS ARM64 UEFI v0.2");
            } else if (streq(cmd, "ls")) {
                PrintLine("bin/  etc/  home/  usr/  var/");
            } else if (cmd[0] != 0) {
                PrintLine("Command not found.");
            }
        }
    };

}
