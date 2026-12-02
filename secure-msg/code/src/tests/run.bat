@echo off
rem 덜미 자동 테스트 (Visual Studio 개발자 명령 프롬프트에서, deolmi 폴더에서 tests\run.bat)
rem 1) 방장 H를 켜 두고 통신·중계 테스트 두 개  2) 실제 deolmi.exe 여럿으로 암호화 대화·합의 잠금·카메라·얼굴 시나리오 (python 필요)
rem 창 화면 라이브러리(C++, 남이 만든 코드)는 경고 없이 먼저 따로
cl /nologo /c /EHsc /W0 /Fo:webview\webview.obj webview\webview.cc || exit /b 1
set CL=/nologo /W4 /utf-8 /Ilibsodium\include
set LINK=/LIBPATH:libsodium\lib\Release
set DEOLMI_HOME=%TEMP%\deolmi-test
cl /Fe:deolmi.exe net.c main.c crypto.c lock.c webview\webview.obj || exit /b 1
cl /Fe:tests\test_net.exe /Fo:tests\ tests\test_net.c || exit /b 1
cl /Fe:tests\test_server.exe /Fo:tests\ tests\test_server.c || exit /b 1
set fail=0
rem 통신 테스트 동안 방장은 카메라 프로그램 없이 (DEOLMI_EYE=none 이면 켜지 못하고 조용히 넘어감)
set DEOLMI_EYE=none
for %%t in (test_net test_server) do (
    start "" /b cmd /c "ping -n 30 127.0.0.1 >nul | .\deolmi.exe H --host >nul"
    ping -n 2 127.0.0.1 >nul
    echo == %%t
    .\tests\%%t.exe || set fail=1
    taskkill /f /im deolmi.exe >nul 2>nul
    ping -n 2 127.0.0.1 >nul
)
set DEOLMI_EYE=
echo == e2e
python tests\e2e.py || set fail=1
exit /b %fail%
