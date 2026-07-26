import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PublicUserProfileScreen() {
  const params = useLocalSearchParams<{ userId?: string | string[] }>();
  const userId = Array.isArray(params.userId) ? params.userId[0] : params.userId;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <View style={styles.avatar}><Text style={styles.avatarText}>F</Text></View>
        <Text style={styles.title}>Traveler profile</Text>
        <Text style={styles.subtitle}>{userId ? `User ${userId}` : 'FlightFits traveler'}</Text>
        <Text style={styles.note}>Public outfits, boards, and travel inspiration will appear here.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.button}>
          <Text style={styles.buttonText}>Go back</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFF9F6' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: '#1F1A18', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 34, fontWeight: '800' },
  title: { marginTop: 18, fontSize: 28, fontWeight: '800', color: '#1F1A18' },
  subtitle: { marginTop: 6, fontSize: 14, color: '#8A7A73' },
  note: { marginTop: 18, textAlign: 'center', fontSize: 16, lineHeight: 24, color: '#6F625D' },
  button: { marginTop: 28, borderRadius: 14, backgroundColor: '#1F1A18', paddingHorizontal: 22, paddingVertical: 14 },
  buttonText: { color: '#FFFFFF', fontWeight: '700' },
});