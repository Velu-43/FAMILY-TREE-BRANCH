import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../features/auth/login_screen.dart';
import '../features/auth/register_screen.dart';
import '../features/dashboard/dashboard_screen.dart';
import '../features/members/members_screen.dart';
import '../features/notifications/notifications_screen.dart';
import '../features/settings/settings_screen.dart';
import '../features/stories/stories_screen.dart';
import '../features/tree/tree_screen.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/login',
    routes: [
      GoRoute(
        path: '/login',
        builder: (_, __) => const LoginScreen(),
      ),
      GoRoute(
        path: '/register',
        builder: (_, __) => const RegisterScreen(),
      ),
      GoRoute(
        path: '/dashboard',
        builder: (_, __) => const DashboardScreen(),
      ),
      GoRoute(
        path: '/notifications',
        builder: (_, __) => const NotificationsScreen(),
      ),
      GoRoute(
        path: '/settings',
        builder: (_, __) => const SettingsScreen(),
      ),
      GoRoute(
        path: '/families/:familyId/tree',
        builder: (_, state) => TreeScreen(
          familyId: state.pathParameters['familyId']!,
        ),
      ),
      GoRoute(
        path: '/families/:familyId/members',
        builder: (_, state) => MembersScreen(
          familyId: state.pathParameters['familyId']!,
        ),
      ),
      GoRoute(
        path: '/families/:familyId/stories',
        builder: (_, state) => StoriesScreen(
          familyId: state.pathParameters['familyId']!,
        ),
      ),
    ],
  );
});
