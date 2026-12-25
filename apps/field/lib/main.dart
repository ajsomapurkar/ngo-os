import 'package:flutter/material.dart';

import 'theme.dart';

void main() => runApp(const FieldApp());

class FieldApp extends StatelessWidget {
  const FieldApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'NGO OS Field',
      theme: buildTheme(Brightness.light),
      darkTheme: buildTheme(Brightness.dark),
      home: const HomeShell(),
    );
  }
}

/// Five destinations from the plan: Today, Cases, Impact, Network, Me.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _index = 0;

  static const _pages = <_TabPage>[
    _TabPage('Today', Icons.today_outlined,
        'Today\'s visits, overdue follow-ups and items waiting to sync.'),
    _TabPage('Cases', Icons.folder_shared_outlined,
        'Your assigned cases. Start a visit or a new intake by voice or form.'),
    _TabPage('Impact', Icons.insights_outlined,
        'Program outcomes from your NGO\'s own records. Arrives in Sprint 10.'),
    _TabPage('Network', Icons.hub_outlined,
        'Verified NGOs, opportunities and referrals. Opens after Gate 2.'),
    _TabPage('Me', Icons.person_outline,
        'Profile, language, workspace and sign out.'),
  ];

  @override
  Widget build(BuildContext context) {
    final page = _pages[_index];
    return Scaffold(
      appBar: AppBar(
        title: Text(page.label),
        actions: const [
          Padding(
            padding: EdgeInsets.only(right: 16),
            child: Center(child: Text('Demo Seva Trust')),
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Text(page.description, style: Theme.of(context).textTheme.bodyLarge),
      ),
      floatingActionButton: _index == 1
          ? FloatingActionButton.extended(
              onPressed: () {},
              icon: const Icon(Icons.add),
              label: const Text('New intake'),
            )
          : null,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (i) => setState(() => _index = i),
        destinations: [
          for (final p in _pages) NavigationDestination(icon: Icon(p.icon), label: p.label),
        ],
      ),
    );
  }
}

class _TabPage {
  const _TabPage(this.label, this.icon, this.description);
  final String label;
  final IconData icon;
  final String description;
}
