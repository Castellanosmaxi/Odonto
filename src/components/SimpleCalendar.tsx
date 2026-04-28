import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '../theme';

interface DotMark {
  color: string;
}

interface DayMark {
  dots?: DotMark[];
  selected?: boolean;
  selectedColor?: string;
}

interface Props {
  markedDates?: Record<string, DayMark>;
  onDayPress?: (day: { dateString: string }) => void;
  selectedDate?: string;
}

const MESES = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre',
];
const DIAS = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

export default function SimpleCalendar({ markedDates = {}, onDayPress, selectedDate }: Props) {
  const hoy = new Date();
  const [year, setYear] = useState(hoy.getFullYear());
  const [month, setMonth] = useState(hoy.getMonth()); // 0-indexed

  const primerDia = new Date(year, month, 1).getDay(); // 0=Dom
  const diasEnMes = new Date(year, month + 1, 0).getDate();
  const todayStr = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2,'0')}-${String(hoy.getDate()).padStart(2,'0')}`;

  const irMesAnterior = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };
  const irMesSiguiente = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  // Construir grilla: semanas x 7
  const celdas: (number | null)[] = [];
  for (let i = 0; i < primerDia; i++) celdas.push(null);
  for (let d = 1; d <= diasEnMes; d++) celdas.push(d);
  while (celdas.length % 7 !== 0) celdas.push(null);

  const semanas: (number | null)[][] = [];
  for (let i = 0; i < celdas.length; i += 7) {
    semanas.push(celdas.slice(i, i + 7));
  }

  const dateString = (day: number) =>
    `${year}-${String(month + 1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;

  return (
    <View style={styles.container}>
      {/* Header mes/año */}
      <View style={styles.header}>
        <TouchableOpacity onPress={irMesAnterior} style={styles.navBtn}>
          <Text style={styles.navArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthTitle}>{MESES[month]} {year}</Text>
        <TouchableOpacity onPress={irMesSiguiente} style={styles.navBtn}>
          <Text style={styles.navArrow}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Nombres días */}
      <View style={styles.daysRow}>
        {DIAS.map(d => (
          <Text key={d} style={styles.dayName}>{d}</Text>
        ))}
      </View>

      {/* Grilla */}
      {semanas.map((semana, si) => (
        <View key={si} style={styles.week}>
          {semana.map((dia, di) => {
            if (!dia) return <View key={di} style={styles.cell} />;
            const ds = dateString(dia);
            const mark = markedDates[ds];
            const isToday = ds === todayStr;
            const isSelected = ds === selectedDate;
            const dots = mark?.dots?.slice(0, 3) ?? [];

            return (
              <TouchableOpacity
                key={di}
                style={styles.cell}
                onPress={() => onDayPress?.({ dateString: ds })}
                activeOpacity={0.7}
              >
                <View style={[
                  styles.dayCircle,
                  isSelected && { backgroundColor: COLORS.primary },
                  isToday && !isSelected && styles.todayCircle,
                ]}>
                  <Text style={[
                    styles.dayText,
                    isSelected && { color: '#fff', fontWeight: '700' },
                    isToday && !isSelected && { color: COLORS.primary, fontWeight: '700' },
                  ]}>
                    {dia}
                  </Text>
                </View>
                {/* Dots */}
                {dots.length > 0 && (
                  <View style={styles.dotsRow}>
                    {dots.map((dot, i) => (
                      <View key={i} style={[styles.dot, { backgroundColor: dot.color }]} />
                    ))}
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#fff', paddingBottom: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  navBtn: { padding: 8 },
  navArrow: { fontSize: 24, color: COLORS.primary, fontWeight: '300' },
  monthTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  daysRow: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  dayName: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  week: { flexDirection: 'row', paddingHorizontal: 8 },
  cell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 3,
    minHeight: 44,
    justifyContent: 'flex-start',
    paddingTop: 2,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayCircle: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  dayText: { fontSize: 14, color: COLORS.text },
  dotsRow: { flexDirection: 'row', gap: 2, marginTop: 1 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
