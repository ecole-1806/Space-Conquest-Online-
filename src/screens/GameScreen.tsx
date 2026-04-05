import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Alert, Dimensions } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getMap } from '../services/sessionService';

const SCREEN_WIDTH = Dimensions.get('window').width;

type Cell = {
  x: number;
  y: number;
  isResource: boolean;
};

export default function GameScreen({ route }: any) {
  const { token } = useAuth();
  const { sessionId } = route.params;

  const [cells, setCells] = useState<Cell[]>([]);
  const [mapWidth, setMapWidth] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMap();
  }, []);

  async function loadMap() {
    if (!token) return;
    try {
      const map = await getMap(token, sessionId);

      // On construit la liste de toutes les cases de la grille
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
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const cellSize = Math.floor(SCREEN_WIDTH / mapWidth);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Carte de jeu</Text>
      <FlatList
        data={cells}
        keyExtractor={(item) => `${item.x}-${item.y}`}
        numColumns={mapWidth}
        renderItem={({ item }) => (
          <View
            style={[
              styles.cell,
              { width: cellSize, height: cellSize },
              item.isResource && styles.resourceCell,
            ]}
          >
            {item.isResource && <Text style={styles.resourceIcon}>★</Text>}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { color: '#fff', fontSize: 20, fontWeight: 'bold', textAlign: 'center', paddingTop: 50, paddingBottom: 16 },
  cell: { borderWidth: 0.5, borderColor: '#333', backgroundColor: '#16213e', justifyContent: 'center', alignItems: 'center' },
  resourceCell: { backgroundColor: '#0f3460' },
  resourceIcon: { color: '#e2b04a', fontSize: 12 },
});
