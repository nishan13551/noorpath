"""Noorpath desktop widget: the surah player pinned to the Windows desktop, like a Rainmeter skin.

Run with pythonw (no console):  pythonw noorpath_widget.pyw
Needs: pip install pywebview   (uses the Edge WebView2 runtime that ships with Windows 10/11)
Build the single NoorpathPlayer.exe for the website with build.ps1.
"""
import ctypes
import json
import os
import shutil
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from ctypes import wintypes

import webview

FROZEN = getattr(sys, "frozen", False)  # running as NoorpathPlayer.exe (PyInstaller)
HERE = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
SITE = "https://surah-nishan.vercel.app"
APP_DIR = os.path.join(os.environ.get("LOCALAPPDATA", HERE), "Noorpath")
DATA = os.path.join(APP_DIR, "widget")
INSTALLED_EXE = os.path.join(APP_DIR, "NoorpathPlayer.exe")
WINDOW_FILE = os.path.join(DATA, "window.json")
STARTUP_LINK = os.path.join(os.environ["APPDATA"], r"Microsoft\Windows\Start Menu\Programs\Startup\Noorpath Player.lnk")
WIDTH, HEIGHT = 512, 276  # two Slate columns wide (256 + 256)

# Private handles: setting argtypes on ctypes.windll.user32 would change pywebview's own calls.
user32 = ctypes.WinDLL("user32")
dwmapi = ctypes.WinDLL("dwmapi")

GWL_EXSTYLE, GWLP_WNDPROC, GWLP_HWNDPARENT = -20, -4, -8
WS_EX_TOOLWINDOW, WS_EX_APPWINDOW = 0x80, 0x40000
WM_WINDOWPOSCHANGING = 0x46
SWP_NOZORDER = 0x4
HWND_BOTTOM = 1

LRESULT = ctypes.c_ssize_t
WNDPROC = ctypes.WINFUNCTYPE(LRESULT, wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM)
user32.GetWindowLongPtrW.restype = ctypes.c_ssize_t
user32.GetWindowLongPtrW.argtypes = [wintypes.HWND, ctypes.c_int]
user32.SetWindowLongPtrW.restype = ctypes.c_ssize_t
user32.SetWindowLongPtrW.argtypes = [wintypes.HWND, ctypes.c_int, ctypes.c_ssize_t]
user32.CallWindowProcW.restype = LRESULT
user32.CallWindowProcW.argtypes = [ctypes.c_ssize_t, wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM]
user32.FindWindowW.restype = wintypes.HWND
for _name in ("IsWindow", "IsIconic", "IsWindowVisible"):
    getattr(user32, _name).argtypes = [wintypes.HWND]
user32.ShowWindow.argtypes = [wintypes.HWND, ctypes.c_int]
user32.SetWindowPos.argtypes = [wintypes.HWND, wintypes.HWND, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, wintypes.UINT]


class WINDOWPOS(ctypes.Structure):
    _fields_ = [("hwnd", wintypes.HWND), ("hwndInsertAfter", wintypes.HWND), ("x", ctypes.c_int), ("y", ctypes.c_int),
                ("cx", ctypes.c_int), ("cy", ctypes.c_int), ("flags", wintypes.UINT)]


def read_json(path, default):
    try:
        with open(path, encoding="utf-8") as file:
            return json.load(file)
    except (OSError, ValueError):
        return default


def write_json(path, value):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as file:
        json.dump(value, file, ensure_ascii=False)


def unblock(path):
    """Drop the "downloaded from the internet" mark (like Properties > Unblock). The person has already
    chosen to run the widget; without this Windows asks again every time it starts with Windows."""
    try:
        os.remove(path + ":Zone.Identifier")
    except OSError:
        pass


def refresh_installed_copy():
    """Running a newer download updates the copy that starts with Windows, and clears its mark."""
    if not FROZEN:
        return
    unblock(sys.executable)
    me = os.path.normcase(os.path.abspath(sys.executable))
    if os.path.exists(INSTALLED_EXE) and me != os.path.normcase(INSTALLED_EXE):
        try:
            if os.path.getsize(INSTALLED_EXE) != os.path.getsize(sys.executable) or os.path.getmtime(INSTALLED_EXE) < os.path.getmtime(sys.executable):
                shutil.copy2(sys.executable, INSTALLED_EXE)
        except OSError:
            pass
    if os.path.exists(INSTALLED_EXE):
        unblock(INSTALLED_EXE)


class Api:
    """Called from the page as window.pywebview.api.*"""

    def chapters(self):
        return read_json(os.path.join(HERE, "chapters.json"), [])

    def captions(self, surah, reciter):
        """Arabic text and ayah timings for a recording, fetched once from the Noorpath site and kept on disk."""
        path = os.path.join(DATA, "captions", f"{int(surah)}-{reciter}.json")
        cached = read_json(path, None)
        if cached is not None:
            return cached
        try:
            request = urllib.request.Request(f"{SITE}/api/recitation-text/{int(surah)}?reciter={reciter}", headers={"User-Agent": "NoorpathWidget/1.0"})
            with urllib.request.urlopen(request, timeout=20) as response:
                captions = [{"ayah": c["ayah"], "arabic": c["arabic"], "timing": c["timing"]} for c in json.load(response)]
        except Exception:
            return None
        write_json(path, captions)
        return captions

    def open_site(self, path="/"):
        webbrowser.open(SITE + path)

    def startup(self):
        return os.path.exists(STARTUP_LINK)

    def set_startup(self, on):
        if not on:
            if os.path.exists(STARTUP_LINK):
                os.remove(STARTUP_LINK)
            return False
        if FROZEN:
            # Keep a copy in AppData, so it still starts if the download is moved or deleted.
            target, args, folder = INSTALLED_EXE, "", APP_DIR
            if os.path.normcase(os.path.abspath(sys.executable)) != os.path.normcase(INSTALLED_EXE):
                try:
                    os.makedirs(APP_DIR, exist_ok=True)
                    shutil.copy2(sys.executable, INSTALLED_EXE)
                except OSError:
                    target, folder = sys.executable, os.path.dirname(sys.executable)
            unblock(target)
        else:
            target = os.path.join(os.path.dirname(sys.executable), "pythonw.exe")
            args, folder = f'"{os.path.abspath(__file__)}"', HERE
        script = (
            "$s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:LINK);"
            "$s.TargetPath=$env:TARGET;$s.Arguments=$env:ARGS;$s.WorkingDirectory=$env:DIR;$s.Save()"
        )
        env = dict(os.environ, LINK=STARTUP_LINK, TARGET=target, ARGS=args, DIR=folder)
        subprocess.run(["powershell", "-NoProfile", "-Command", script], env=env, creationflags=0x08000000, check=False)
        return os.path.exists(STARTUP_LINK)

    def close(self):
        threading.Thread(target=lambda: webview.windows[0].destroy(), daemon=True).start()


class MARGINS(ctypes.Structure):
    _fields_ = [("left", ctypes.c_int), ("right", ctypes.c_int), ("top", ctypes.c_int), ("bottom", ctypes.c_int)]


def frost(window):
    """Frosted glass like Slate's FrostedGlass cards: Windows 11 acrylic behind a see-through page,
    rounded corners, and the real card size (pywebview takes a frame off frameless windows)."""
    form = window.native
    hwnd = form.Handle.ToInt64()
    from System import Action
    from System.Drawing import Color

    def black():
        # DWM shows the backdrop wherever the window paints black.
        form.BackColor = Color.Black
        if getattr(form, "browser", None) and getattr(form.browser, "webview", None):
            form.browser.webview.DefaultBackgroundColor = Color.Transparent

    form.Invoke(Action(black))
    for attribute, value in ((20, 1), (33, 2), (38, 3)):  # dark mode, round corners, acrylic backdrop
        data = ctypes.c_int(value)
        dwmapi.DwmSetWindowAttribute(wintypes.HWND(hwnd), attribute, ctypes.byref(data), 4)
    margins = MARGINS(-1, -1, -1, -1)
    dwmapi.DwmExtendFrameIntoClientArea(wintypes.HWND(hwnd), ctypes.byref(margins))
    user32.SetWindowPos(hwnd, None, 0, 0, WIDTH, HEIGHT, 0x2 | 0x4 | 0x10 | 0x20)  # NOMOVE|NOZORDER|NOACTIVATE|FRAMECHANGED


def pin_to_desktop(window):
    """Behave like a Rainmeter skin set to "On desktop": below every app window,
    no taskbar button, and still there after Win+D (the desktop owns the window)."""
    hwnd = window.native.Handle.ToInt64()

    style = user32.GetWindowLongPtrW(hwnd, GWL_EXSTYLE)
    user32.SetWindowLongPtrW(hwnd, GWL_EXSTYLE, (style | WS_EX_TOOLWINDOW) & ~WS_EX_APPWINDOW)
    desktop = user32.FindWindowW("Progman", None)
    if desktop:
        user32.SetWindowLongPtrW(hwnd, GWLP_HWNDPARENT, desktop)

    old_proc = user32.GetWindowLongPtrW(hwnd, GWLP_WNDPROC)

    def proc(h, message, wparam, lparam):
        # Whatever asks to raise the widget (a click, Alt+Tab), keep it at the bottom.
        if message == WM_WINDOWPOSCHANGING and lparam:
            pos = WINDOWPOS.from_address(lparam)
            if not pos.flags & SWP_NOZORDER:
                pos.hwndInsertAfter = HWND_BOTTOM
        return user32.CallWindowProcW(old_proc, h, message, wparam, lparam)

    window._noor_proc = WNDPROC(proc)  # keep the callback alive
    user32.SetWindowLongPtrW(hwnd, GWLP_WNDPROC, ctypes.cast(window._noor_proc, ctypes.c_void_p).value)
    user32.SetWindowPos(hwnd, HWND_BOTTOM, 0, 0, 0, 0, 0x1 | 0x2 | 0x10)  # NOSIZE|NOMOVE|NOACTIVATE
    threading.Thread(target=keep_on_desktop, args=(hwnd,), daemon=True).start()


def keep_on_desktop(hwnd):
    """When Explorer restarts (Windhawk mods, updates, a crash) the desktop window is replaced and the
    widget loses its owner, so "Show desktop" would hide it for good. Re-attach to the new desktop,
    and bring the card back if anything minimized or hid it, like Rainmeter does."""
    while user32.IsWindow(hwnd):
        time.sleep(2)
        desktop = user32.FindWindowW("Progman", None)
        if desktop and user32.GetWindowLongPtrW(hwnd, GWLP_HWNDPARENT) != desktop:
            user32.SetWindowLongPtrW(hwnd, GWLP_HWNDPARENT, desktop)
            user32.SetWindowPos(hwnd, HWND_BOTTOM, 0, 0, 0, 0, 0x1 | 0x2 | 0x10)
        if user32.IsIconic(hwnd) or not user32.IsWindowVisible(hwnd):
            user32.ShowWindow(hwnd, 4)  # SW_SHOWNOACTIVATE
            user32.SetWindowPos(hwnd, HWND_BOTTOM, 0, 0, 0, 0, 0x1 | 0x2 | 0x10)


def work_area():
    """The primary screen without the taskbar: (left, top, right, bottom)."""
    rect = wintypes.RECT()
    user32.SystemParametersInfoW(0x30, 0, ctypes.byref(rect), 0)  # SPI_GETWORKAREA
    return rect.left, rect.top, rect.right, rect.bottom


def main():
    # One widget at a time: opening the exe again does nothing while it is already running.
    kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
    global _instance
    _instance = kernel32.CreateMutexW(None, False, "Local\\NoorpathPlayerWidget")
    if ctypes.get_last_error() == 183:  # ERROR_ALREADY_EXISTS
        return
    refresh_installed_copy()
    left, top, right, bottom = work_area()
    saved = read_json(WINDOW_FILE, {})
    # First run: the top-right corner of the screen. After that, wherever it was dragged (kept on screen).
    x = min(max(saved.get("x", right - WIDTH - 24), left), right - WIDTH)
    y = min(max(saved.get("y", top + 24), top), bottom - HEIGHT)
    window = webview.create_window(
        "Noorpath Player", os.path.join(HERE, "widget.html"), js_api=Api(),
        width=WIDTH, height=HEIGHT, x=x, y=y, frameless=True, easy_drag=False, resizable=False,
        transparent=True, shadow=False, background_color="#1a1c22", focus=True,
    )

    def moved(nx, ny):
        write_json(WINDOW_FILE, {"x": nx, "y": ny})

    # --float: an ordinary window in front of others (to look at it while changing the design).
    def shown():
        frost(window)
        if "--float" not in sys.argv:
            pin_to_desktop(window)

    window.events.shown += shown
    window.events.moved += moved
    webview.start(private_mode=False, storage_path=os.path.join(DATA, "webview"), debug="--debug" in sys.argv)


if __name__ == "__main__":
    main()
