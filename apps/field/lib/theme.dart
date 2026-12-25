import 'package:flutter/material.dart';

/// Mirrors packages/tokens/tokens.json.
class AppColors {
  static const primary = Color(0xFF2E3A87);
  static const accent = Color(0xFFC98A12);
  static const verified = Color(0xFF1F7A55);
  static const bg = Color(0xFFFAF8F4);
  static const primaryDark = Color(0xFF9AA6F2);
  static const bgDark = Color(0xFF14131C);
}

ThemeData buildTheme(Brightness brightness) {
  final dark = brightness == Brightness.dark;
  final scheme = ColorScheme.fromSeed(
    seedColor: AppColors.primary,
    brightness: brightness,
    primary: dark ? AppColors.primaryDark : AppColors.primary,
    secondary: AppColors.accent,
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: dark ? AppColors.bgDark : AppColors.bg,
    // 48 px minimum touch targets for field use.
    materialTapTargetSize: MaterialTapTargetSize.padded,
    visualDensity: VisualDensity.standard,
  );
}
