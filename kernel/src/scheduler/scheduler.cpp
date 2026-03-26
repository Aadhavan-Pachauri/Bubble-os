#include "scheduler/scheduler.hpp"

namespace BubbleOS {
    namespace Scheduler {
        static Task tasks[1024];
        static uint32_t task_count = 0;
        static uint32_t current_task_id = 0;

        void Scheduler::Init() {
            // Initializing multi-core scheduler...
        }

        void Scheduler::AddTask(Task* task) {
            tasks[task_count++] = *task;
        }

        void Scheduler::Yield() {
            // Yield CPU time to other tasks...
            Schedule();
        }

        void Scheduler::Schedule() {
            // High-performance task switching logic...
            // current_task_id = (current_task_id + 1) % task_count;
        }

        Task* Scheduler::GetCurrentTask() {
            return &tasks[current_task_id];
        }
    }
}
