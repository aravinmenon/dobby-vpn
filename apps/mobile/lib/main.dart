import 'package:flutter/material.dart';
import 'api/dobby_api.dart';
import 'screens/login_screen.dart';
import 'screens/vpn_home_screen.dart';

void main() {
  runApp(const DobbyVpnApp());
}

class DobbyVpnApp extends StatefulWidget {
  const DobbyVpnApp({super.key});

  @override
  State<DobbyVpnApp> createState() => _DobbyVpnAppState();
}

class _DobbyVpnAppState extends State<DobbyVpnApp> {
  final DobbyApiClient _api = DobbyApiClient();
  DobbySession? _session;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'DobbyVPN',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF080808),
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFFFF6A00),
          surface: Color(0xFF111111),
        ),
        useMaterial3: true,
      ),
      home: _session == null || _session!.approvalStatus != 'APPROVED'
          ? LoginScreen(
              api: _api,
              pendingSession: _session,
              onAuthenticated: (s) => setState(() => _session = s),
              onLogout: () => setState(() => _session = null),
            )
          : VpnHomeScreen(
              api: _api,
              session: _session!,
              onLogout: () => setState(() => _session = null),
            ),
    );
  }
}
