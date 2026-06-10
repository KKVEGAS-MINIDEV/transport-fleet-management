@echo off
SET REPO_URL=%1

if "%REPO_URL%"=="" (
    echo =======================================================
    echo [⚠️ WARNING] Please provide your GitHub repository URL!
    echo =======================================================
    echo.
    echo How to use:
    echo 1. Go to https://github.com and create a new repository (empty, without README).
    echo 2. Run this command again with your repository URL.
    echo.
    echo Example:
    echo deploy.bat https://github.com/your-username/your-repo-name.git
    echo.
    exit /b 1
)

echo.
echo [1/3] Adding files to Git...
git add .

echo.
echo [2/3] Committing changes...
git commit -m "feat: serverless nextjs architecture for Cloudflare deployment"

echo.
echo [3/3] Setting remote and pushing to %REPO_URL%...
git remote remove origin >nul 2>&1
git remote add origin %REPO_URL%
git branch -M main
git push -u origin main

echo.
echo =======================================================
echo [🎉 SUCCESS] Code uploaded successfully to GitHub!
echo =======================================================
echo Next steps:
echo 1. Go to Cloudflare Dashboard (dash.cloudflare.com)
echo 2. Create a Pages project, select this GitHub repository.
echo 3. Build Settings:
echo    - Framework preset: Next.js
echo    - Root directory: /frontend
echo    - Build command: npx @cloudflare/next-on-pages
echo    - Build output directory: .vercel/output/static
echo 4. Add your LINE keys under Settings -> Environment variables.
echo =======================================================
