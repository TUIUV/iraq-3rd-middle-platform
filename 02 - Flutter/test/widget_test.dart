import 'package:flutter_test/flutter_test.dart';
import 'package:iraq3edu_app/main.dart';

void main() {
  testWidgets('Iraq3EduApp renders main shell', (WidgetTester tester) async {
    await tester.pumpWidget(const Iraq3EduApp());
    expect(find.text('منصة الثالث المتوسط الخارجي'), findsOneWidget);
  });
}
