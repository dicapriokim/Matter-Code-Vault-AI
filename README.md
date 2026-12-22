# 🔐 Matter Code Vault AI (v5.2.3)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Home Assistant Add-on](https://img.shields.io/badge/Home%20Assistant-Add--on-41BDF5?logo=home-assistant)](https://www.home-assistant.io/)

[🇺🇸 Scroll down for the English Guide](#english-version)

---

## 🇰🇷 한국어 가이드 (Korean Guide)

> **Matter 기기 구매·설치 후 QR 코드 스티커를 분실하거나 보관하지 못했을 때, 추후 재페어링(초기화·허브 교체·이사 등) 시 곤란함을 겪지 않도록 미리 QR 코드와 11자리 페어링 코드를 편하게 백업해 두는 Home Assistant 전용 보조 도구입니다.**

> [!WARNING]
> **⚠️ 백업 보조 도구 사용 시 필수 권고사항 (반드시 읽어주세요)**
> 1. **백업 직후 1회 검증 권고**: 새 Matter 기기를 등록한 뒤에는 **PC 화면에 띄운 백업 QR 코드로 실제 스마트폰 스캔·페어링이 정상 인식되는지 추가로 1회 확인**해 두시기를 권고합니다.
> 2. **원본 QR 스티커 별도 보관 권고**: 본 앱은 편의를 위한 **백업 보조용 도구**입니다. 스캔 오인식이나 예기치 못한 데이터 유실에 대비해 본 앱만 100% 맹신하지 마시고, **반드시 기기 박스나 별도 보관함에 원본 QR 스티커를 함께 보관**하시기 바랍니다.

---

## 📑 목차

1. [개요 및 동작 구조 (Overview)](#1-개요-및-동작-구조-overview)
2. [주요 기능 (Key Features)](#2-주요-기능-key-features)
3. [설치 방법 (Home Assistant 애드온)](#3-설치-방법-home-assistant-애드온)
4. [권장 사용 흐름 (백업 ➔ 검증 ➔ PC 화면 재페어링)](#4-권장-사용-흐름-백업--검증--pc-화면-재페어링)
5. [보조 기능: 로컬 AI 서버 연동 가이드 (선택 사항)](#5-보조-기능-로컬-ai-서버-연동-가이드-선택-사항)
6. [릴리즈 내역 및 라이선스](#6-릴리즈-내역-및-라이선스)

---

## 1. 개요 및 동작 구조 (Overview)

스마트홈 Matter 기기를 설치하고 나면 제품 박스나 QR 스티커를 잃어버려, 나중에 기기를 초기화하거나 허브를 바꿀 때 재페어링이 막막해지는 경우가 많습니다.

**Matter Code Vault AI**는 **Home Assistant(HA) 내부 애드온(앱)으로 단독 구동**되며, Matter 기기의 QR 코드와 11자리 설정 코드를 미리 안전하게 모아두고 **필요할 때 PC 화면(HA 대시보드)에 QR을 띄워 놓고 스마트폰으로 바로 스캔해 간편하게 재페어링**할 수 있도록 돕습니다.

### 🏗️ 시스템 구성 (HA 단독 구동 + 선택적 로컬 AI 연동)

```mermaid
flowchart LR
    USER["💻 PC 웹 브라우저 (HA 대시보드)<br/>백업된 QR 코드 화면 표시"] -.->|"📱 스마트폰 카메라로<br/>바로 스캔해 재페어링"| MATTER["🔌 Matter 스마트홈 기기"]

    subgraph HA["🏠 Home Assistant (메인 구동)"]
        ADDON["🔐 Matter Code Vault 애드온 (필수/단독 구동)<br/>QR 저장 · Verhoeff 보정 · 라벨 출력 · JSON 백업<br/>데이터 저장: /data/matter_data.json"]
    end

    subgraph LOCALAI["🖥️ 미니 PC 로컬 AI 서버 (선택/보조용)"]
        OLLAMA["⚡ Ollama (:11434)<br/>👁️ moondream (QR 비전 분석)<br/>🧠 qwen2.5:3b (한글 기기 작명)"]
    end

    USER <-->|"Ingress 사이드바"| ADDON
    ADDON -.->|"선택 연동 (AI 스캔/작명 시에만 호출)<br/>http://<로컬AI_IP>:11434/v1"| OLLAMA
```

- **메인 구동 (필수)**: Home Assistant 내부 애드온으로 완전히 독립 실행됩니다. **로컬 AI를 설치하지 않아도** QR 등록, 조회, PC 화면 재페어링, JSON 백업/복원, 라벨 출력 등 모든 핵심 기능이 100% 정상 작동합니다.
- **로컬 AI 연동 (선택/보조용)**: 흐릿한 QR 사진의 정밀 보정이나 기기 이름 자동 추천 기능이 필요할 때만, 별도(또는 공용) 미니 PC의 로컬 AI 서버를 보조로 연결해 사용할 수 있습니다.

---

## 2. 주요 기능 (Key Features)

1. **PC 화면 기반 간편 재페어링 & 중앙 백업 관리**
   - 기기별 설치 장소(거실, 안방 등), 카테고리(조명, 센서 등), 제조사(Aqara, Eve 등)로 체계적으로 정리하고, 재페어링 시 PC 화면에서 바로 QR을 크게 띄워 스마트폰으로 스캔할 수 있습니다.
2. **수학적 오타 자가 보정 (Verhoeff Checksum)**
   - 카메라/OCR 스캔 시 숫자 `0`을 `6`이나 `8`로 잘못 읽는 현상을 Verhoeff 체크섬 알고리즘으로 자동 검증하고 복원합니다.
3. **라벨 스티커 이미지(PNG) 출력 지원**
   - 열전사 라벨 프린터로 인쇄해 기기 본체나 보관 파일에 붙일 수 있는 QR + 기기 정보 라벨 PNG를 즉시 생성합니다.
4. **JSON 전체 데이터 백업/복원 & 중복 방지**
   - 등록된 모든 기기 데이터를 `.json` 파일로 내보내기·불러오기할 수 있으며, 복원 시 중복 등록을 자동으로 걸러냅니다.
5. **크리에이터 보안 마스킹 모드 (🛡️)**
   - 화면 공유·녹화 시 민감한 QR 코드 이미지와 11자리 페어링 코드를 원클릭으로 가림 처리합니다.

---

## 3. 설치 방법 (Home Assistant 애드온)

Home Assistant **애드온 스토어**에 아래 저장소 URL을 추가하여 바로 설치할 수 있습니다.

```text
https://github.com/dicapriokim/Matter-Code-Vault-AI.git
```

1. Home Assistant에서 **[설정] ➔ [애드온] ➔ [애드온 스토어]**로 이동합니다.
2. 우측 상단 **메뉴(점 3개 ⋮)** 클릭 ➔ **[저장소]**를 선택합니다.
3. 위 URL(`https://github.com/dicapriokim/Matter-Code-Vault-AI.git`)을 붙여넣고 **[추가]**를 클릭합니다.
4. 목록에서 **Matter Code Vault AI**를 찾아 **[설치]** 후 **[시작]**합니다. *(사이드바 표시를 켜면 HA 좌측 메뉴에서 바로 열 수 있습니다.)*

---

## 4. 권장 사용 흐름 (백업 ➔ 검증 ➔ PC 화면 재페어링)

1. **기기 구매 직후 사전 백업**: 기기 설치 전/직후에 카메라 스캔 또는 사진 업로드로 QR 코드와 11자리 코드를 등록합니다.
   - *(참고: 브라우저 보안 정책상 실시간 카메라는 **HTTPS** 또는 **localhost** 접속이 필요하며, HTTP 접속 시에는 **'사진 업로드'** 기능을 이용하세요.)*
2. **백업 QR 정상 작동 1회 확인 (권고)**:
   - 등록 직후 기기 카드의 상태 배지가 **🔵 파란색(MT 페이로드 정상 포함)**인지 먼저 확인하세요. *(🔴 빨간색은 페이로드 없이 11자리 숫자 코드만 저장된 상태이므로 QR 스캔 재등록을 권장합니다.)*
   - 이어서 상세 화면의 백업 QR 코드를 스마트폰으로 비춰 정상 인식·페어링이 가능한지 1회 확인하고, **원본 QR 스티커도 분실하지 않게 별도 보관**해 둡니다.
3. **추후 재페어링 시 활용**: 기기 초기화나 허브 변경이 필요할 때 **PC 브라우저로 HA 대시보드의 Matter Code Vault를 열어 QR 코드를 띄워 놓고, 스마트폰으로 편하게 스캔**해 페어링합니다.
4. **이중 데이터 백업 (HA 백업 + JSON 내보내기)**: 기기 정보는 HA 컨테이너 내부 `/data/matter_data.json`에 저장되어 Home Assistant 자체 정기 백업에도 자동 포함됩니다. 다만 애드온을 실수로 제거할 때 데이터가 함께 삭제될 수 있으므로, 새 기기를 등록한 뒤에는 앱 내 **`[💾 데이터 백업]`**으로 `.json` 파일을 PC나 클라우드에 한 번 더 내려받아 **이중 보관**하시는 것을 권장합니다.

---

## 5. 보조 기능: 로컬 AI 서버 연동 가이드 (선택 사항)

> 📌 **안내**: 로컬 AI 서버가 없어도 기기 백업, QR 조회, JSON 백업/복원, 라벨 출력 등 **앱의 모든 핵심 기능은 100% 정상 구동**됩니다.

스캔 정밀 보정(비전 분석)과 지능형 한글 기기 작명 추천을 **보조 기능**으로 함께 사용하려면, 미니 PC 등에 공용 로컬 AI 서버(Ollama)를 먼저 구축한 뒤 연결합니다.

1. **로컬 AI 서버 구축 (Proxmox VE LXC 미니 PC 권장)**
   - N150 등 가성비 미니 PC로 Intel iGPU 가속 Ollama 공용 AI 서버를 구축하는 올인원 가이드를 참고하세요:
   - 👉 [**미니 PC 가성비 로컬 AI 서버 구축 가이드 (`LocalAI-ollama-openai`)**](https://github.com/dicapriokim/LocalAI-ollama-openai)
2. **필요한 Ollama 모델**
   - **비전(QR/이미지) 분석**: `moondream:latest`
   - **텍스트/한글 작명**: `qwen2.5:3b`
3. **HA 애드온 연결 설정**
   - Home Assistant ➔ Matter Code Vault AI 애드온 ➔ **[구성(Configuration)]** 탭의 `local_ai_ip` 항목에 로컬 AI 서버 IP(예: `192.168.x.x` 또는 `superllm.local`)를 입력하고 저장·재시작합니다.

---

## 6. 릴리즈 내역 및 라이선스

### 🏆 공식 릴리즈 내역 (v5.2.3)
- **v5.2.3**: AI 작명 프롬프트 고도화(오타 자동 교정, 이모지/특수문자 차단), JSON 정규식 안전 파싱 및 이미지 메모리 자동 해제(`revokeObjectURL`) 적용
- **v5.2.2**: 저전력 미니 PC(N95/N150) 환경을 위한 AI 프록시 타임아웃 180초 연장
- **v5.2.1**: AI 프록시 에러 UI 시각화 및 시스템 프롬프트 독립 전송
- **v5.1.9~v5.1.10**: 스마트 교집합 필터 및 안전한 삭제 확인 모달 도입
- **v5.1.7**: Verhoeff 체크섬 기반 11자리 페어링 코드 수학적 오인식 교정 파이프라인 탑재

---
---

<a id="english-version"></a>

## 🇺🇸 English Guide

> **A Home Assistant companion add-on designed to safely back up your Matter device QR codes and 11-digit setup codes in advance—so you never get stuck re-pairing a device after losing the original sticker.**

> [!WARNING]
> **⚠️ Important Safety Recommendations**
> 1. **Verify Once After Backup**: After registering a device, please **verify at least once** that your smartphone can properly scan/pair using the backed-up QR code displayed on your PC screen.
> 2. **Keep Original QR Stickers**: This app is a **backup assistant tool**. Do not rely on it 100% alone—always **store the original physical QR stickers** (or device box) in a safe place as your primary backup.

---

### 🏗️ Architecture (HA Standalone Core + Optional Local AI)
- **Core App (Required)**: Runs completely standalone inside **Home Assistant** as an Add-on (with Ingress sidebar support). All core features (QR backup, PC-screen re-pairing, Verhoeff checksum correction, PNG label export, JSON backup/restore) work **100% offline without any AI server**.
- **Local AI Assistant (Optional)**: For AI-assisted OCR refinement (`moondream:latest`) and smart device naming (`qwen2.5:3b`), optionally connect a shared mini-PC Ollama server.

### 🚀 Installation (Home Assistant Add-on)
Add this repository URL under **Settings ➔ Add-ons ➔ Add-on Store ➔ Menu (⋮) ➔ Repositories**:

```text
https://github.com/dicapriokim/Matter-Code-Vault-AI.git
```

Find **Matter Code Vault AI**, click **Install**, and **Start**.

### 💡 Usage Highlights
1. **Back Up Early**: Register your Matter QR code via camera (requires HTTPS or `localhost`) or photo upload.
2. **Verify & Re-pair Easily**: Confirm the device card shows a **🔵 blue badge** (valid MT payload included; 🔴 red means 11-digit code only), verify once by scanning the QR on your **PC screen** with your phone, and always keep the physical original sticker safe.
3. **Dual Backup (HA Backup + JSON Export)**: Data is saved at `/data/matter_data.json` (included in Home Assistant snapshots). For extra safety against accidental add-on removal, periodically export a `.json` backup to your PC or cloud.

### 🤖 Optional Local AI Integration (Ollama)
1. **Build a Budget Mini-PC Local AI Server**: 👉 [**Mini-PC Local AI Server Guide (`LocalAI-ollama-openai`)**](https://github.com/dicapriokim/LocalAI-ollama-openai)
2. **Pull Models**: `moondream:latest` (vision) and `qwen2.5:3b` (text/naming).
3. **Configure Add-on**: Set `local_ai_ip` in the HA add-on **Configuration** tab (e.g., `192.168.x.x` or `superllm.local`) and restart the add-on.

---

### 📄 License & Contributor
- Designed by **돼지지렁이 (PigWorm)** — `v5.2.3`
- Distributed under the **MIT License**. Copyright (c) 2026 돼지지렁이. All rights reserved.
