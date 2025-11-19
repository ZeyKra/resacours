"use client";
import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { useState, useEffect } from "react";

interface Reservation {
    id: string;
    client: string;
    start: string;
    end: string;
}

interface Room {
    id: string;
    name: string;
    capacity: number;
    reservation: Reservation[];
}

interface HourData {
    hour: string;
    reservations: number;
}

export default function Statistics({ isAnimationActive = true }) {
    const [data, setData] = useState<HourData[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchRoomsAndCalculateStats = async () => {
            try {
                const response = await fetch("/api/room/");
                const rooms: Room[] = await response.json();

                // Créer un compteur pour chaque heure de 8h à 20h
                const hourCounts: { [key: string]: number } = {};
                for (let h = 8; h <= 20; h++) {
                    hourCounts[`${h.toString().padStart(2, '0')}:00`] = 0;
                }

                // Pour chaque réservation, compter les heures couvertes
                rooms.forEach(room => {
                    room.reservation.forEach(res => {
                        const start = new Date(res.start);
                        const end = new Date(res.end);
                        
                        // Arrondir au début de l'heure
                        const startHour = start.getHours();
                        const endHour = end.getHours();
                        const endMinute = end.getMinutes();
                        
                        // Compter chaque heure complète ou partielle couverte
                        for (let h = startHour; h <= endHour; h++) {
                            // Vérifier si l'heure est dans la plage 8-20
                            if (h >= 8 && h <= 20) {
                                const hourKey = `${h.toString().padStart(2, '0')}:00`;
                                
                                // Si c'est la dernière heure et qu'elle se termine à :00, ne pas la compter
                                if (h === endHour && endMinute === 0) {
                                    continue;
                                }
                                
                                if (hourCounts[hourKey] !== undefined) {
                                    hourCounts[hourKey]++;
                                }
                            }
                        }
                    });
                });

                // Convertir en tableau pour le graphique
                const chartData: HourData[] = Object.entries(hourCounts)
                    .map(([hour, count]) => ({
                        hour,
                        reservations: count
                    }))
                    .sort((a, b) => a.hour.localeCompare(b.hour));

                setData(chartData);
            } catch (error) {
                console.error("Erreur lors du chargement des statistiques:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchRoomsAndCalculateStats();
    }, []);

    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-900">
                <div className="text-lg text-zinc-600 dark:text-zinc-400">Chargement des statistiques…</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900 p-6">
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 mb-6">
                    Statistiques des réservations
                </h1>
                <div className="bg-white dark:bg-zinc-800 rounded-lg shadow-lg p-6">
                    <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50 mb-4">
                        Heures les plus demandées
                    </h2>
                    <ResponsiveContainer width="100%" height={400}>
                        <AreaChart
                            data={data}
                            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                        >
                            <defs>
                                <linearGradient id="colorReservations" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                            <XAxis 
                                dataKey="hour" 
                                stroke="#71717a"
                                style={{ fontSize: '12px' }}
                            />
                            <YAxis 
                                stroke="#71717a"
                                style={{ fontSize: '12px' }}
                                label={{ value: 'Nombre de réservations', angle: -90, position: 'insideLeft' }}
                            />
                            <Tooltip 
                                contentStyle={{ 
                                    backgroundColor: '#18181b', 
                                    border: 'none', 
                                    borderRadius: '8px',
                                    color: '#fafafa'
                                }}
                                labelStyle={{ color: '#a1a1aa' }}
                            />
                            <Area 
                                type="monotone" 
                                dataKey="reservations" 
                                stroke="#3b82f6" 
                                fillOpacity={1} 
                                fill="url(#colorReservations)" 
                                isAnimationActive={isAnimationActive}
                                strokeWidth={2}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                    <div className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
                        <p>Ce graphique montre le nombre total de réservations pour chaque heure de la journée.</p>
                        <p className="mt-1">Les réservations de plusieurs heures sont comptabilisées pour chaque heure couverte.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
