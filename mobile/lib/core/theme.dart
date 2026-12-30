import 'package:flutter/material.dart';

/// ROOTS & RELICS — Heritage Design System Theme
class AppTheme {
  static const Color brandPrimary = Color(0xFF183B2D); // Deep Forest Green
  static const Color brandDark = Color(0xFF263B30); // Dark Moss
  static const Color heritageGold = Color(0xFFC9A45C); // Muted Gold
  static const Color warmCream = Color(0xFFF7F0E3); // Warm Cream
  static const Color limestone = Color(0xFFEAE3D3); // Limestone
  static const Color sageGreen = Color(0xFFA4A88B); // Sage Green
  static const Color textCharcoal = Color(0xFF292D29); // Primary Ink
  static const Color cardSurface = Color(0xFFFDF9F1); // Soft Parchment

  // Kept as alias for any existing callers
  static const Color heritageAmber = heritageGold;

  static ThemeData get lightTheme {
    final base = ThemeData.light(useMaterial3: true);
    return base.copyWith(
      colorScheme: ColorScheme.fromSeed(
        seedColor: brandPrimary,
        primary: brandPrimary,
        secondary: heritageGold,
        surface: cardSurface,
        onPrimary: warmCream,
        onSurface: textCharcoal,
      ),
      scaffoldBackgroundColor: warmCream,
      appBarTheme: const AppBarTheme(
        backgroundColor: brandPrimary,
        foregroundColor: warmCream,
        elevation: 0,
        centerTitle: false,
        iconTheme: IconThemeData(color: heritageGold),
      ),
      cardTheme: CardThemeData(
        color: cardSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: Color(0xFFD7CCB4)),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: brandPrimary,
          foregroundColor: warmCream,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: brandPrimary,
          side: const BorderSide(color: Color(0xFFD7CCB4)),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: warmCream,
        labelStyle: const TextStyle(color: Color(0xFF5B6258)),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xFFD7CCB4)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xFFD7CCB4)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: heritageGold, width: 1.5),
        ),
      ),
      dividerTheme: const DividerThemeData(color: limestone),
    );
  }
}
