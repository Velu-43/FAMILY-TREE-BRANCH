import 'package:flutter/material.dart';

class AppTheme {
  static const Color brandPrimary = Color(0xFF047857); // Emerald 700
  static const Color brandDark = Color(0xFF022C22); // Emerald 950
  static const Color heritageAmber = Color(0xFFD97706);

  static ThemeData get lightTheme {
    final base = ThemeData.light(useMaterial3: true);
    return base.copyWith(
      colorScheme: ColorScheme.fromSeed(
        seedColor: brandPrimary,
        primary: brandPrimary,
        secondary: heritageAmber,
        surface: const Color(0xFFFAFAF9),
      ),
      scaffoldBackgroundColor: const Color(0xFFFAFAF9),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.white,
        foregroundColor: Color(0xFF1C1917),
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        color: Colors.white,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: Color(0xFFE7E5E4)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xFFD6D3D1)),
        ),
      ),
    );
  }
}
