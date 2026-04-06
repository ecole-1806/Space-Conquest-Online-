import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Alert, Dimensions, TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getMap, getGameState, submitActions } from '../services/sessionService';

const SCREEN_WIDTH = Dimensions.get('window').width;

type Cell = {
  x: number;
  y: number;
  isResource: boolean;
};

export default function GameScreen({ route, navigation }: any) {
  const { token } = useAuth();
  const { sessionId } = route.params;

  const [cells, setCells] = useState<Cell[]>([]);
  const [mapWidth, setMapWidth] = useState(0);
  const [gameState, setGameState] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAll();
    // Polling toutes les 30 secondes pour récupérer l'état du jeu
    const interval = setInterval(loadGameState, 30000);
    return () => clearInterval(interval);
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

      // Si la partie est terminée, on retourne à l'accueil
      if (state.status === 'finished') {
        Alert.alert('Partie terminée !', 'La partie est terminée.', [
          { text: 'OK', onPress: () => navigation.navigate('Home') },
        ]);
      }
    } catch (error: any) {
      console.log('Erreur polling:', error.message);
    }
  }

  async function handleSubmitActions() {
    if (!token) return;
    try {
      // Pour l'instant on soumet un tour vide (pas d'actions)
      await submitActions(token, sessionId, []);
      Alert.alert('Succès', 'Actions soumises !');
      loadGameState();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  const cellSize = Math.floor(SCREEN_WIDTH / mapWidth);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tour {gameState?.round ?? '?'}</Text>

      <FlatList
        data={cells}
        keyExtractor={(item) => `${item.x}-${item.y}`}
        numColumns={mapWidth}
        renderItem={({ item }) => {
          const ship = gameState?.ships?.find(
            (s: any) => s.x === item.x && s.y === item.y
          );
          return (
            <View
              style={[
                styles.cell,
                { width: cellSize, height: cellSize },
                item.isResource && styles.resourceCell,
              ]}
            >
              {ship && <Text style={styles.shipIcon}>🚀</Text>}
              {!ship && item.isResource && <Text style={styles.resourceIcon}>★</Text>}
            </View>
          );
        }}
      />

      <View style={styles.infoBar}>
        <Text style={styles.infoText}>
          Actions soumises : {gameState?.round_actions_submitted ? 'Oui' : 'Non'}
        </Text>
        {!gameState?.round_actions_submitted && (
          <TouchableOpacity style={styles.button} onPress={handleSubmitActions}>
            <Text style={styles.buttonText}>Soumettre mes actions</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1a1a2e' },
  title: { color: '#fff', fontSize: 20, fontWeight: 'bold', textAlign: 'center', paddingTop: 50, paddingBottom: 16 },
  cell: { borderWidth: 0.5, borderColor: '#333', backgroundColor: '#16213e', justifyContent: 'center', alignItems: 'center' },
  resourceCell: { backgroundColor: '#0f3460' },
  resourceIcon: { color: '#e2b04a', fontSize: 12 },
  shipIcon: { fontSize: 12 },
  infoBar: { padding: 16, backgroundColor: '#16213e' },
  infoText: { color: '#aaa', textAlign: 'center', marginBottom: 12 },
  button: { backgroundColor: '#1a73e8', borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
