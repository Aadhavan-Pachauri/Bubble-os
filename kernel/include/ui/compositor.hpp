#pragma once

#include "bubble_types.hpp"

namespace BubbleOS {
    namespace UI {
        struct RenderWindow {
            uint32_t id;
            int x, y;
            uint32_t width, height;
            bool isVisible;
        };

        class Compositor {
        public:
            static void Init();
            static void RegisterWindow(RenderWindow* window);
            static void RenderFrame();
            static void Apply3DEffects();
            static void SetScaling(float scale);
        };
    }
}
