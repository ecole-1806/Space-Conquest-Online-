import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getSession, leaveSession, startSession, deleteSession, kickPlayer, banPlayer } from '../services/sessionService';

export default function LobbyScreen({ route, navigation }: any) {
  const { token } = useAuth();
  const { sessionId } = route.params;

  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // On recharge la session toutes les 5 seconde pour voir les nouveaux joueur
  useEffect(() => {
    loadSession();
    const interval = setInterval(loadSession, 5000);
    return () => clearInterval(interval);
  }, []);

  async function loadSession() {
    if (!token) return;
    try {
      const data = await getSession(token, sessionId);
      setSession(data);
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLeave() {
    if (!token) return;
    try {
      await leaveSession(token, sessionId);
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  }

  async function handleStart() {
    if (!token) return;
    try {
      await startSession(token, sessionId);
      navigation.navigate('Game', { sessionId });
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  }

  async function handleDelete() {
    if (!token) return;
    try {
      await deleteSession(token, sessionId);
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  }

  async function handleKick(playerId: number) {
    if (!token) return;
    try {
      await kickPlayer(token, sessionId, playerId);
      loadSession();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  }

  async function handleBan(playerId: number) {
    if (!token) return;
    try {
      await banPlayer(token, sessionId, playerId);
      loadSession();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const isCreator = session?.creator?.id === session?.players?.find((p: any) => p.is_creator)?.id;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Salon d'attente</Text>
      <Text style={styles.code}>Code : {session?.invite_code}</Text>

      <Text style={styles.sectionTitle}>Joueurs ({session?.players?.length ?? 0})</Text>
      <FlatList
        data={session?.players}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.playerRow}>
            <Text style={styles.playerName}>{item.name}</Text>
            {item.is_creator && <Text style={styles.creatorBadge}>Créateur</Text>}
            {session?.is_creator && !item.is_creator && (
              <View style={styles.moderationButtons}>
                <TouchableOpacity style={styles.kickButton} onPress={() => handleKick(item.id)}>
                  <Text style={styles.moderationText}>Kick</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.banButton} onPress={() => handleBan(item.id)}>
                  <Text style={styles.moderationText}>Ban</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      />

      <TouchableOpacity style={styles.buttonDanger} onPress={handleLeave}>
        <Text style={styles.buttonText}>Quitter la session</Text>
      </TouchableOpacity>

      {session?.is_creator && (
        <>
          <TouchableOpacity style={styles.button} onPress={handleStart}>
            <Text style={styles.buttonText}>Démarrer la partie</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.buttonDanger} onPress={handleDelete}>
            <Text style={styles.buttonText}>Supprimer la session</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ //fait par l'IA
  container: { flex: 1, padding: 24, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 8, marginTop: 40 },
  code: { fontSize: 14, color: '#666', marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  playerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  playerName: { fontSize: 16, flex: 1 },
  creatorBadge: { fontSize: 12, color: '#1a73e8', fontWeight: 'bold' },
  button: { backgroundColor: '#1a73e8', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 12 },
  buttonDanger: { backgroundColor: '#e84545', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 12 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  moderationButtons: { flexDirection: 'row', gap: 8 },
  kickButton: { backgroundColor: '#f0a500', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  banButton: { backgroundColor: '#e84545', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  moderationText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
});
