#include "ui/app.hpp"
#include "drivers/framebuffer.hpp"

namespace BubbleOS::UI::Apps {

    class AppCalculator : public UIApp {
    public:
        const char* Title() const override { return "Calculator"; }
        int DefaultWidth() override { return 240; }
        int DefaultHeight() override { return 340; }

        AppCalculator() : accumulator(0), current(0), op('+'), newNumber(true) {
            display[0] = '0'; display[1] = 0;
        }

        void Draw(int x, int y, int w, int h) override {
            // Display area
            Drivers::Framebuffer::FillRoundedRect(x + 10, y + 10, w - 20, 50, 8, 0x0D1117);
            
            // Align text right (roughly)
            int len = 0; while (display[len]) len++;
            int textX = x + w - 20 - (len * 16);
            if (textX < x + 15) textX = x + 15;
            Drivers::Framebuffer::DrawTextScaled(textX, y + 30, display, 0xFFFFFF, 2);

            // Draw grid (4 cols, 5 rows)
            const char* labels[5][4] = {
                {"C", "+/-", "%", "/"},
                {"7", "8",   "9", "x"},
                {"4", "5",   "6", "-"},
                {"1", "2",   "3", "+"},
                {"0", ".",   "",  "="}
            };
            
            int bw = (w - 50) / 4;
            int bh = (h - 90) / 5;

            for (int r = 0; r < 5; r++) {
                for (int c = 0; c < 4; c++) {
                    if (r == 4 && c == 2) continue; // Skip empty space after dot
                    
                    int bx = x + 10 + c * (bw + 10);
                    int by = y + 70 + r * (bh + 10);
                    int bw_actual = bw;
                    
                    if (r == 4 && c == 0) bw_actual = bw * 2 + 10; // Zero button stands out

                    uint32_t color = 0x30363D; // Dark grey
                    if (c == 3) color = 0xD29922; // Orange ops
                    else if (r == 0) color = 0x8B949E; // Light grey top row

                    Drivers::Framebuffer::FillRoundedRect(bx, by, bw_actual, bh, 8, color);
                    Drivers::Framebuffer::DrawTextScaled(bx + bw_actual/2 - 8, by + bh/2 - 8, labels[r][c], 0xFFFFFF, 2);
                }
            }
        }

        void HandleInput(const InputEvent& event) override {
            if (event.type == KeyEvent::Char) {
                char ch = event.character;
                if (ch >= '0' && ch <= '9') {
                    if (newNumber) { current = ch - '0'; newNumber = false; }
                    else { current = current * 10 + (ch - '0'); }
                    UpdateDisplay(current);
                } else if (ch == '+' || ch == '-' || ch == '*' || ch == '/') {
                    Calculate();
                    op = ch;
                    newNumber = true;
                } else if (ch == '=' || ch == '\r' || ch == '\n') {
                    Calculate();
                    op = '+';
                    newNumber = true;
                } else if (ch == 'c' || ch == 'C') {
                    accumulator = 0; current = 0; op = '+'; newNumber = true;
                    UpdateDisplay(0);
                }
            }
        }

    private:
        int64_t accumulator;
        int64_t current;
        char op;
        bool newNumber;
        char display[32];

        void UpdateDisplay(int64_t val) {
            int n = 0;
            if (val == 0) { display[n++] = '0'; }
            else {
                if (val < 0) { display[n++] = '-'; val = -val; }
                char tmp[20]; int t = 0;
                while (val > 0) { tmp[t++] = '0' + (val % 10); val /= 10; }
                while (t > 0) display[n++] = tmp[--t];
            }
            display[n] = 0;
        }

        void Calculate() {
            if (op == '+') accumulator += current;
            else if (op == '-') accumulator -= current;
            else if (op == '*') accumulator *= current;
            else if (op == '/') { if (current != 0) accumulator /= current; }
            current = accumulator;
            UpdateDisplay(accumulator);
        }
    };

}
