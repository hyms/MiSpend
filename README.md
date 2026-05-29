# MiSpend Authentication Module Documentation

## Overview
Secure local authentication module for the MiSpend mobile application using React Native.

## Features
- **Local Biometric Authentication**: Supports fingerprint and FaceID/TouchID via `expo-local-authentication`.
- **PIN Security**: 4-digit PIN authentication using `expo-secure-store` for encrypted storage.
- **UX/UI**: Modern design using Slate and Emerald color palettes with instant visual feedback.

## Setup
1. Ensure `expo-secure-store` and `expo-local-authentication` are installed.
2. The authentication flow is initialized on App launch via `AuthService.isBiometricAvailable()`.

## API (`src/services/authService.ts`)
- `isBiometricAvailable()`: Checks hardware and enrollment status.
- `authenticateBiometric()`: Triggers native biometric dialog.
- `savePin(pin: string)`: Securely saves the PIN.
- `verifyPin(inputPin: string)`: Validates PIN against stored hash.
