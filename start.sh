#!/bin/bash
# ============================================
# MyDesk - Quick Start Script (Linux/macOS)
# ============================================
# วิธีใช้: chmod +x start.sh && ./start.sh

set -e

echo "🚀 MyDesk - Quick Start"
echo "========================"
echo ""

# ตรวจสอบ Node.js
if ! command -v node &> /dev/null; then
    echo "❌ ไม่พบ Node.js"
    echo "กรุณาติดตั้ง Node.js v18+ จาก https://nodejs.org"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js เวอร์ชันเกินกว่าที่กำหนด (ต้อง v18+)"
    echo "เวอร์ชันปัจจุบัน: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v)"

# ตรวจสอบ npm
if ! command -v npm &> /dev/null; then
    echo "❌ ไม่พบ npm"
    exit 1
fi

echo "✅ npm $(npm --version)"
echo ""

# ตรวจสอบ node_modules
if [ ! -d "node_modules" ]; then
    echo "📦 ติดตั้ง dependencies..."
    npm install --legacy-peer-deps
    echo ""
fi

# คัดลอก .env.local ถ้ายังไม่มี
if [ ! -f ".env.local" ]; then
    echo "📋 คัดลอก .env.example -> .env.local"
    cp .env.example .env.local
    echo ""
fi

echo "🎯 เริ่ม MyDesk ในโหมด development..."
echo "   (กด Ctrl+C เพื่อหยุด)"
echo ""

npm run dev
