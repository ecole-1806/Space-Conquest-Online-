import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useAuth } from '../context/AuthContext';
import { joinSession } from '../services/sessionService';

export default function JoinSessionScreen({ navigation }: any) {
  const { token } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [loading, setLoading] = useState(false);
  const [scanned, setScanned] = useState(false);

  // Si on n'a pas encore la réponse sur la permission
  if (!permission) {
    return <View style={styles.container} />;
  }

  // Si la permission est refusée, on demande
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>On a besoin de la caméra pour scanner le QR code</Text>
        <Text style={styles.link} onPress={requestPermission}>Autoriser la caméra</Text>
      </View>
    );
  }

  async function handleScan({ data }: { data: string }) {
    if (scanned || loading || !token) return;
    setScanned(true);
    setLoading(true);
    try {
      const session = await joinSession(token, data);
      navigation.navigate('Lobby', { sessionId: session.id });
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
      setScanned(false); // permet de rescanner si erreur
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Scanner le QR code</Text>
      <CameraView
        style={styles.camera}
        onBarcodeScanned={handleScan}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
      />
      {loading && (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.overlayText}>Connexion en cours...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' },
  title: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 24, marginTop: 60 },
  camera: { width: '80%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden' },
  text: { color: '#fff', textAlign: 'center', padding: 24, fontSize: 16 },
  link: { color: '#1a73e8', fontSize: 16, marginTop: 12 },
  overlay: { position: 'absolute', justifyContent: 'center', alignItems: 'center' },
  overlayText: { color: '#fff', marginTop: 12, fontSize: 16 },
});
