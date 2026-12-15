import 'dart:async';
import 'package:flutter/material.dart';
import '../api/dobby_api.dart';
import 'select_server_screen.dart';

class VpnHomeScreen extends StatefulWidget {
  final DobbyApiClient api;
  final DobbySession session;
  final VoidCallback onLogout;

  const VpnHomeScreen({
    super.key,
    required this.api,
    required this.session,
    required this.onLogout,
  });

  @override
  State<VpnHomeScreen> createState() => _VpnHomeScreenState();
}

class _VpnHomeScreenState extends State<VpnHomeScreen> {
  String _state = 'idle'; // idle | connecting | connected
  int _seconds = 0;
  Timer? _timer;

  List<VpnNodeItem> _nodes = [];
  VpnNodeItem? _selectedNode;
  bool _autoSelect = true;

  bool _killSwitch = true;
  bool _adBlockDns = true;
  bool _autoWifi = false;
  String _profileMode = 'Standard';

  @override
  void initState() {
    super.initState();
    _loadNodes();
  }

  Future<void> _loadNodes() async {
    try {
      final list = await widget.api.fetchNodes();
      if (mounted && list.isNotEmpty) {
        setState(() {
          _nodes = list;
          _selectedNode ??= list.first;
        });
      }
    } catch (_) {
      // Keep fallback if offline
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _toggleConnect() {
    if (_state == 'connected') {
      _timer?.cancel();
      setState(() {
        _state = 'idle';
        _seconds = 0;
      });
      return;
    }
    if (_state == 'connecting') return;
    setState(() => _state = 'connecting');
    Future.delayed(const Duration(seconds: 1), () {
      if (!mounted) return;
      setState(() => _state = 'connected');
      _timer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (mounted) setState(() => _seconds += 1);
      });
    });
  }

  String _formatDuration(int total) {
    final h = (total ~/ 3600).toString().padLeft(2, '0');
    final m = ((total % 3600) ~/ 60).toString().padLeft(2, '0');
    final s = (total % 60).toString().padLeft(2, '0');
    return '$h:$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    final serverCode = _selectedNode?.countryCode ?? 'IN';
    final serverCity = _selectedNode?.city ?? 'Mumbai';

    return Scaffold(
      appBar: AppBar(
        backgroundColor: const Color(0xFFFF6A00),
        title: const Row(
          children: [
            Icon(Icons.bolt, color: Colors.white),
            SizedBox(width: 6),
            Text('DobbyVPN', style: TextStyle(fontWeight: FontWeight.w800)),
          ],
        ),
        actions: [
          TextButton.icon(
            onPressed: () async {
              final result = await Navigator.of(context).push<Map<String, dynamic>>(
                MaterialPageRoute(
                  builder: (_) => SelectServerScreen(
                    nodes: _nodes,
                    selected: _selectedNode,
                    autoSelect: _autoSelect,
                  ),
                ),
              );
              if (result != null) {
                setState(() {
                  _autoSelect = result['auto'] as bool;
                  _selectedNode = result['node'] as VpnNodeItem?;
                });
              }
            },
            icon: const Icon(Icons.public, color: Colors.white, size: 18),
            label: Text(
              '${_autoSelect ? 'Auto' : serverCode} • $serverCity',
              style: const TextStyle(color: Colors.white, fontSize: 12),
            ),
          ),
          IconButton(
            onPressed: widget.onLogout,
            icon: const Icon(Icons.logout, color: Colors.white),
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          children: [
            // 4-Column Stats Bar
            Container(
              padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 12),
              decoration: BoxDecoration(
                color: const Color(0xFF111111),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: Colors.white12),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  _StatCol(label: 'Server', value: serverCode, color: const Color(0xFFFF6A00)),
                  _StatCol(label: 'Duration', value: _formatDuration(_seconds)),
                  _StatCol(label: 'Down', value: _state == 'connected' ? '48.2M' : '0 B/s'),
                  _StatCol(label: 'Up', value: _state == 'connected' ? '21.6M' : '0 B/s'),
                ],
              ),
            ),
            const Spacer(),
            Text(
              _state == 'idle'
                  ? 'Hi, we are ready.\nTap the button below to start :)'
                  : _state == 'connecting'
                      ? 'As Fast As Lightning ($_profileMode)...'
                      : 'Protected via $serverCity • $_profileMode Mode',
              textAlign: TextAlign.center,
              style: const TextStyle(color: Colors.white70, fontSize: 15),
            ),
            const SizedBox(height: 24),
            Container(
              width: 110,
              height: 110,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: _state == 'connected'
                    ? Colors.emerald.withOpacity(0.18)
                    : const Color(0xFFFF6A00).withOpacity(0.16),
                border: Border.all(
                  color: _state == 'connected' ? Colors.greenAccent : const Color(0xFFFF6A00),
                  width: 3,
                ),
              ),
              child: Icon(
                Icons.bolt,
                size: 54,
                color: _state == 'connected' ? Colors.greenAccent : const Color(0xFFFF6A00),
              ),
            ),
            const Spacer(),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor:
                      _state == 'connected' ? Colors.green : const Color(0xFFFF6A00),
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: const StadiumBorder(),
                ),
                onPressed: _state == 'connecting' ? null : _toggleConnect,
                child: Text(
                  _state == 'connected'
                      ? 'CONNECTED • TAP TO STOP'
                      : _state == 'connecting'
                          ? 'CONNECTING...'
                          : 'CONNECT',
                  style: const TextStyle(fontWeight: FontWeight.w800, letterSpacing: 1),
                ),
              ),
            ),
            const SizedBox(height: 16),
            // Quick Protection Toggles
            Row(
              children: ['Standard', 'Streaming', 'Gaming'].map((m) {
                final active = _profileMode == m;
                return Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    child: ChoiceChip(
                      label: Center(child: Text(m, style: const TextStyle(fontSize: 11))),
                      selected: active,
                      selectedColor: const Color(0xFFFF6A00),
                      onSelected: (_) => setState(() => _profileMode = m),
                    ),
                  ),
                );
              }).toList(),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                _ToggleChip(
                  label: 'Kill Switch',
                  active: _killSwitch,
                  onTap: () => setState(() => _killSwitch = !_killSwitch),
                ),
                const SizedBox(width: 8),
                _ToggleChip(
                  label: 'Ad-Block DNS',
                  active: _adBlockDns,
                  onTap: () => setState(() => _adBlockDns = !_adBlockDns),
                ),
                const SizedBox(width: 8),
                _ToggleChip(
                  label: 'Auto Wi-Fi',
                  active: _autoWifi,
                  onTap: () => setState(() => _autoWifi = !_autoWifi),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _StatCol extends StatelessWidget {
  final String label;
  final String value;
  final Color? color;

  const _StatCol({required this.label, required this.value, this.color});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(label, style: const TextStyle(color: Colors.white54, fontSize: 11)),
        const SizedBox(height: 4),
        Text(
          value,
          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: color ?? Colors.white),
        ),
      ],
    );
  }
}

class _ToggleChip extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;

  const _ToggleChip({required this.label, required this.active, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            color: active ? const Color(0xFFFF6A00).withOpacity(0.18) : const Color(0xFF111111),
            border: Border.all(color: active ? const Color(0xFFFF6A00) : Colors.white12),
          ),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: active ? const Color(0xFFFF9E5E) : Colors.white54,
            ),
          ),
        ),
      ),
    );
  }
}
