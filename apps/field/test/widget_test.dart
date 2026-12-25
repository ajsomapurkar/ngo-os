import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ngo_os_field/main.dart';

void main() {
  testWidgets('shows five tabs and switches to Cases', (tester) async {
    await tester.pumpWidget(const FieldApp());

    for (final label in ['Today', 'Cases', 'Impact', 'Network', 'Me']) {
      expect(find.text(label), findsWidgets);
    }

    await tester.tap(find.text('Cases').last);
    await tester.pumpAndSettle();
    expect(find.text('New intake'), findsOneWidget);
  });
}
