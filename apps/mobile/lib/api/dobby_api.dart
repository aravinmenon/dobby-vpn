import 'dart:convert';
import 'package:http/http.dart' as http;

class VpnNodeItem {
  final String id;
  final String name;
  final String countryCode;
  final String city;
  final String tier;
  final int activePeers;
  final int maxPeers;

  VpnNodeItem({
    required this.id,
    required this.name,
    required this.countryCode,
    required this.city,
    required this.tier,
    required this.activePeers,
    required this.maxPeers,
  });

  factory VpnNodeItem.fromJson(Map<String, dynamic> json) {
    return VpnNodeItem(
      id: json['id'] as String,
      name: json['name'] as String,
      countryCode: json['countryCode'] as String,
      city: json['city'] as String,
      tier: json['tier'] as String,
      activePeers: (json['activePeers'] as num?)?.toInt() ?? 0,
      maxPeers: (json['maxPeers'] as num?)?.toInt() ?? 250,
    );
  }
}

class DobbySession {
  final String accessToken;
  final String email;
  final String role;
  final String approvalStatus;

  DobbySession({
    required this.accessToken,
    required this.email,
    required this.role,
    required this.approvalStatus,
  });
}

String defaultApiBaseUrl() {
  const fromDefine = String.fromEnvironment('API_BASE');
  if (fromDefine.isNotEmpty) return fromDefine;
  const isRelease = bool.fromEnvironment('dart.vm.product');
  return isRelease ? 'https://dobby-vpn.onrender.com' : 'http://10.0.2.2:4000';
}

class DobbyApiClient {
  // Release builds hit production. Debug / emulator uses host loopback.
  final String baseUrl;

  DobbyApiClient({String? baseUrl}) : baseUrl = baseUrl ?? defaultApiBaseUrl();

  Future<String?> requestOtp(String email) async {
    final res = await http.post(
      Uri.parse('$baseUrl/auth/otp/request'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email}),
    );
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) {
      throw Exception(data['message'] ?? 'Failed to send OTP');
    }
    return data['devOtp'] as String?;
  }

  Future<DobbySession> verifyOtp(String email, String code) async {
    final res = await http.post(
      Uri.parse('$baseUrl/auth/otp/verify'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'email': email,
        'code': code,
        'deviceName': 'DobbyVPN Android',
      }),
    );
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) {
      throw Exception(data['message'] ?? 'Invalid OTP');
    }
    final user = data['user'] as Map<String, dynamic>;
    return DobbySession(
      accessToken: data['accessToken'] as String,
      email: user['email'] as String,
      role: user['role'] as String,
      approvalStatus: user['approvalStatus'] as String,
    );
  }

  Future<List<VpnNodeItem>> fetchNodes() async {
    final res = await http.get(Uri.parse('$baseUrl/nodes'));
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    final raw = (data['nodes'] as List<dynamic>? ?? []);
    return raw.map((e) => VpnNodeItem.fromJson(e as Map<String, dynamic>)).toList();
  }
}
