import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, TextInput } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { createSession } from '../services/sessionService';

export default function HomeScreen({ navigation }: any) {
  const { token, signOut } = useAuth();
  const [sessionName, setSessionName] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleCreateSession() {
    if (!token) return;
    if (!sessionName) {
      Alert.alert('Erreur', 'Donne un nom à ta session');
      return;
    }
    setLoading(true);
    try {
      const session = await createSession(token, sessionName);
      navigation.navigate('Lobby', { sessionId: session.id });
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Space Conquest</Text>
      <Text style={styles.subtitle}>Que veux-tu faire ?</Text>

      <TextInput
        style={styles.input}
        placeholder="Nom de la session"
        value={sessionName}
        onChangeText={setSessionName}
      />
      <TouchableOpacity style={styles.button} onPress={handleCreateSession} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Créer une session</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={styles.buttonSecondary} onPress={() => navigation.navigate('JoinSession')}>
        <Text style={styles.buttonSecondaryText}>Rejoindre via QR code</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton} onPress={signOut}>
        <Text style={styles.logoutText}>Se déconnecter</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({ //généré avec IA, j'ai juste changé les couleurs et les marges
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 16, textAlign: 'center', color: '#666', marginBottom: 40 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 16 },
  button: { backgroundColor: '#1a73e8', borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 16 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  buttonSecondary: { borderWidth: 2, borderColor: '#1a73e8', borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 40 },
  buttonSecondaryText: { color: '#1a73e8', fontWeight: 'bold', fontSize: 16 },
  logoutButton: { alignItems: 'center' },
  logoutText: { color: '#999', fontSize: 14 },
});
