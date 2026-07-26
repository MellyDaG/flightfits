import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface TripFeaturePlaceholderProps {
  title: string;
  description: string;
  emoji: string;
}

export function TripFeaturePlaceholder({
  title,
  description,
  emoji,
}: TripFeaturePlaceholderProps) {
  const params = useLocalSearchParams<{ tripId?: string | string[] }>();
  const tripId = Array.isArray(params.tripId) ? params.tripId[0] : params.tripId;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Text style={styles.emoji}>{emoji}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => tripId ? router.replace(`/trip/${tripId}`) : router.back()}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>Back to trip</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFF9F6' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  emoji: { fontSize: 52, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'center', color: '#1F1A18' },
  description: { marginTop: 12, fontSize: 16, lineHeight: 24, textAlign: 'center', color: '#6F625D' },
  button: { marginTop: 28, borderRadius: 14, backgroundColor: '#1F1A18', paddingHorizontal: 22, paddingVertical: 14 },
  pressed: { opacity: 0.75 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
