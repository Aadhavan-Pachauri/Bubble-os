#include "ui/app.hpp"

namespace BubbleOS::UI::Apps {
    class AppTerminal; class AppFiles; class AppNotes;
    class AppCalculator; class AppSysInfo; class AppAbout;
}

#include "apps/app_terminal.cpp"
#include "apps/app_files.cpp"
#include "apps/app_notes.cpp"
#include "apps/app_calculator.cpp"
#include "apps/app_sysinfo.cpp"
#include "apps/app_about.cpp"

namespace BubbleOS::UI {
    UIApp* CreateAppTerminal() { return new Apps::AppTerminal(); }
    UIApp* CreateAppFiles() { return new Apps::AppFiles(); }
    UIApp* CreateAppNotes() { return new Apps::AppNotes(); }
    UIApp* CreateAppCalculator() { return new Apps::AppCalculator(); }
    UIApp* CreateAppSysInfo() { return new Apps::AppSysInfo(); }
    UIApp* CreateAppAbout() { return new Apps::AppAbout(); }
}
