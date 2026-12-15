import 'package:flutter/material.dart';
import '../api/dobby_api.dart';

class SelectServerScreen extends StatelessWidget {
  final List<VpnNodeItem> nodes;
  final VpnNodeItem? selected;
  final bool autoSelect;

  const SelectServerScreen({
    super.key,
    required this.nodes,
    required this.selected,
    required this.autoSelect,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: const Color(0xFFFF6A00),
        title: const Text('Select Server', style: TextStyle(fontWeight: FontWeight.w800)),
      ),
      body: ListView(
        children: [
          ListTile(
            leading: const CircleAvatar(
              backgroundColor: Color(0x33FF6A00),
              child: Icon(Icons.bolt, color: Color(0xFFFF6A00)),
            ),
            title: const Text('Auto select', style: TextStyle(fontWeight: FontWeight.bold)),
            subtitle: const Text('Fastest node (Recommended)'),
            trailing: autoSelect
                ? const Icon(Icons.check_circle, color: Color(0xFFFF6A00))
                : const Icon(Icons.signal_cellular_alt, color: Colors.greenAccent),
            onTap: () => Navigator.of(context).pop({
              'auto': true,
              'node': nodes.isNotEmpty ? nodes.first : null,
            }),
          ),
          const Divider(color: Colors.white12),
          ...nodes.map((node) {
            final isSelected = !autoSelect && selected?.id == node.id;
            return ListTile(
              leading: CircleAvatar(
                backgroundColor: const Color(0xFF1A1A1A),
                child: Text(
                  node.countryCode,
                  style: const TextStyle(color: Color(0xFFFF9E5E), fontWeight: FontWeight.bold),
                ),
              ),
              title: Text(node.name),
              subtitle: Text('${node.city} • ${node.tier}'),
              trailing: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.signal_cellular_alt, color: Colors.greenAccent, size: 18),
                  if (isSelected) ...[
                    const SizedBox(width: 8),
                    const Icon(Icons.check_circle, color: Color(0xFFFF6A00)),
                  ],
                ],
              ),
              onTap: () => Navigator.of(context).pop({
                'auto': false,
                'node': node,
              }),
            );
          }),
        ],
      ),
    );
  }
}
