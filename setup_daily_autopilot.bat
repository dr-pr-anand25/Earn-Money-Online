@echo off
schtasks /Create /TN "EarnMoneyOnline_DailyAutopilot" /TR "python E:\GITHUB\Earn-Money-Online\scripts\auto_maintain.py" /SC DAILY /ST 20:00 /F
echo [OK] Registered daily 8:00 PM IST zero-cost autopilot task!
pause
