import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Alert, TouchableOpacity, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../context/AuthContext';
import { getMap, getGameState, submitActions } from '../services/sessionService';

type Cell = {
  x: number;
  y: number;
  isResource: boolean;
};

type PendingAction = {
  type: string;
  ship_id: number;
  ship_type_id: number;
  target_x: number;
  target_y: number;
};

// Composant cellule isolé avec React.memo
// → ne se re-render que si ses propres props changent
type CellProps = {
  cell: Cell;
  isMyShip: boolean;
  isEnemyShip: boolean;
  isSelected: boolean;
  isTarget: boolean;
  cellSize: number;
  onPress: (cell: Cell) => void;
};

const GameCell = React.memo(({ cell, isMyShip, isEnemyShip, isSelected, isTarget, cellSize, onPress }: CellProps) => {
  return (
    <TouchableOpacity
      onPress={() => onPress(cell)}
      activeOpacity={0.6}
      delayPressIn={0}
      style={[
        styles.cell,
        { width: cellSize, height: cellSize },
        cell.isResource && styles.resourceCell,
        isMyShip && styles.myShipCell,
        isEnemyShip && styles.enemyShipCell,
        isSelected && styles.selectedCell,
        isTarget && styles.targetCell,
      ]}
    >
      {isMyShip ? <Text style={styles.icon}>🚀</Text>
        : isEnemyShip ? <Text style={styles.icon}>👾</Text>
        : cell.isResource ? <Text style={styles.resourceIcon}>★</Text>
        : isTarget ? <Text style={styles.icon}>🎯</Text>
        : null}
    </TouchableOpacity>
  );
});

export default function GameScreen({ route, navigation }: any) {
  const { token, user } = useAuth();
  const { sessionId } = route.params;

  const [cells, setCells] = useState<Cell[]>([]);
  const [mapWidth, setMapWidth] = useState(0);
  const [gameState, setGameState] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedShip, setSelectedShip] = useState<any>(null);
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const intervalRef = React.useRef<any>(null);

  useEffect(() => {
    loadAll();
    intervalRef.current = setInterval(loadGameState, 30000);
    return () => clearInterval(intervalRef.current);
  }, []);

  async function loadAll() {
    if (!token) return;
    try {
      const [map, state] = await Promise.all([
        getMap(token, sessionId),
        getGameState(token, sessionId),
      ]);
      const allCells: Cell[] = [];
      for (let y = 0; y < map.height; y++) {
        for (let x = 0; x < map.width; x++) {
          const isResource = map.resource_nodes.some(
            (node: { x: number; y: number }) => node.x === x && node.y === y
          );
          allCells.push({ x, y, isResource });
        }
      }
      setCells(allCells);
      setMapWidth(map.width);
      setGameState(state);
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadGameState() {
    if (!token) return;
    try {
      const state = await getGameState(token, sessionId);
      setGameState(state);
      if (state.status === 'finished') {
        clearInterval(intervalRef.current);
        Alert.alert('Partie terminée !', 'La partie est terminée.', [
          { text: 'OK', onPress: () => navigation.navigate('Home') },
        ]);
      }
    } catch (error: any) {
      console.log('Erreur polling:', error.message);
    }
  }

  const handleCellPress = useCallback((cell: Cell) => {
    const myShips = gameState?.ships?.filter((s: any) => s.owner_id === user?.id) ?? [];
    const shipOnCell = myShips.find((s: any) => s.x === cell.x && s.y === cell.y);

    if (shipOnCell) {
      setSelectedShip(shipOnCell);
      return;
    }

    if (selectedShip) {
      const action: PendingAction = {
        type: 'move',
        ship_id: selectedShip.id,
        ship_type_id: selectedShip.ship_type_id,
        target_x: cell.x,
        target_y: cell.y,
      };
      setPendingActions(prev => [...prev, action]);
      setSelectedShip(null);
    }
  }, [gameState, selectedShip, user]);

  async function handleSubmit() {
    if (!token || pendingActions.length === 0) {
      Alert.alert('Attention', 'Sélectionne un vaisseau puis une case cible.');
      return;
    }
    setSubmitting(true);
    try {
      await submitActions(token, sessionId, pendingActions);
      setPendingActions([]);
      setSelectedShip(null);
      Alert.alert('Succès', 'Actions soumises !');
      loadAll();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  const myShips = gameState?.ships?.filter((s: any) => s.owner_id === user?.id) ?? [];
  const otherShips = gameState?.ships?.filter((s: any) => s.owner_id !== user?.id) ?? [];
  const myResources = user?.id ? (gameState?.resources?.[user.id] ?? 0) : 0;
  const cellSize = 18;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <Text style={styles.title}>Tour {gameState?.round ?? '?'}</Text>
        <Text style={styles.subtitle}>{user?.name}</Text>
      </View>

      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>🚀 {myShips.length}</Text>
          <Text style={styles.statLabel}>Vaisseaux</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>⚡ {myResources}</Text>
          <Text style={styles.statLabel}>Ressources</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>📋 {pendingActions.length}</Text>
          <Text style={styles.statLabel}>Actions</Text>
        </View>
      </View>

      <View style={styles.instructionBar}>
        {selectedShip ? (
          <Text style={styles.instructionText}>✅ Vaisseau sélectionné — tape une case pour le déplacer</Text>
        ) : (
          <Text style={styles.instructionText}>👆 Tape sur un de tes vaisseaux 🚀 pour le sélectionner</Text>
        )}
      </View>

      <ScrollView horizontal directionalLockEnabled={false}>
      <FlatList
        data={cells}
        keyExtractor={(item) => `${item.x}-${item.y}`}
        numColumns={mapWidth}
        nestedScrollEnabled
        disableScrollViewPanResponder
        renderItem={({ item }) => {
          const myShip = myShips.find((s: any) => s.x === item.x && s.y === item.y);
          const enemyShip = otherShips.find((s: any) => s.x === item.x && s.y === item.y);
          const isSelected = !!(selectedShip && myShip && selectedShip.id === myShip.id);
          const isTarget = pendingActions.some(a => a.target_x === item.x && a.target_y === item.y);

          return (
            <GameCell
              cell={item}
              isMyShip={!!myShip}
              isEnemyShip={!!enemyShip}
              isSelected={isSelected}
              isTarget={isTarget}
              cellSize={cellSize}
              onPress={handleCellPress}
            />
          );
        }}
      />
      </ScrollView>

      <View style={styles.bottomBar}>
        {pendingActions.length > 0 && (
          <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={submitting}>
            {submitting
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.submitText}>Soumettre {pendingActions.length} action(s)</Text>
            }
          </TouchableOpacity>
        )}
        {pendingActions.length > 0 && (
          <TouchableOpacity style={styles.cancelButton} onPress={() => { setPendingActions([]); setSelectedShip(null); }}>
            <Text style={styles.cancelText}>Annuler tout</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1a1a2e' },
  header: { paddingTop: 55, paddingBottom: 6, alignItems: 'center' },
  title: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  subtitle: { color: '#aaa', fontSize: 12, marginTop: 2 },
  statsBar: { flexDirection: 'row', backgroundColor: '#16213e', paddingVertical: 8, paddingHorizontal: 16, justifyContent: 'space-around', alignItems: 'center' },
  statItem: { alignItems: 'center' },
  statValue: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  statLabel: { color: '#aaa', fontSize: 10, marginTop: 2 },
  statDivider: { width: 1, height: 28, backgroundColor: '#2a2a4a' },
  instructionBar: { backgroundColor: '#0d0d1a', paddingVertical: 6, paddingHorizontal: 12 },
  instructionText: { color: '#7eb8f7', fontSize: 12, textAlign: 'center' },
  cell: { borderWidth: 0.5, borderColor: '#2a2a4a', backgroundColor: '#16213e', justifyContent: 'center', alignItems: 'center' },
  resourceCell: { backgroundColor: '#0f3460' },
  myShipCell: { backgroundColor: '#1a4a1a' },
  enemyShipCell: { backgroundColor: '#4a1a1a' },
  selectedCell: { backgroundColor: '#4a8a1a', borderColor: '#8aff00', borderWidth: 1.5 },
  targetCell: { backgroundColor: '#2a2a0a', borderColor: '#ffff00', borderWidth: 1 },
  resourceIcon: { color: '#e2b04a', fontSize: 10 },
  icon: { fontSize: 10 },
  bottomBar: { padding: 12, backgroundColor: '#16213e', borderTopWidth: 1, borderTopColor: '#2a2a4a', gap: 8 },
  submitButton: { backgroundColor: '#1a73e8', borderRadius: 8, padding: 12, alignItems: 'center' },
  submitText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  cancelButton: { alignItems: 'center', padding: 6 },
  cancelText: { color: '#888', fontSize: 13 },
});
