import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:family_tree_branch_mobile/main.dart';

void main() {
  testWidgets('App launches on Login screen with privacy notice', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: FamilyTreeBranchApp()));
    await tester.pumpAndSettle();
    expect(find.text('FAMILY TREE BRANCH'), findsOneWidget);
    expect(find.text('Living members stay private by default.'), findsOneWidget);
    expect(find.text('Sign In'), findsOneWidget);
  });
}
