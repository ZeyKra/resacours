"use client"

import { convertRecordToId } from "@/lib/surreal-util";
import { useState, useEffect } from "react";

interface TimeSlot {
    hour: number;
    minute: number;
}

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

interface ReservationDisplay {
    id: string;
    client: string;
    startDate: Date;
    endDate: Date;
    roomName: string;
}

export default function Calendar() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedRoom, setSelectedRoom] = useState<string>("");
    const [rooms, setRooms] = useState<Room[]>([]);
    const [reservations, setReservations] = useState<ReservationDisplay[]>([]);
    const [selectedTimeSlot, setSelectedTimeSlot] = useState<{ day: Date; time: TimeSlot } | null>(null);
    const [reservationDate, setReservationDate] = useState<string>("");
    const [startTime, setStartTime] = useState<string>("");
    const [endTime, setEndTime] = useState<string>("");
    const [clientName, setClientName] = useState<string>("");
    const [isLoading, setIsLoading] = useState(true);
    const [deleteTarget, setDeleteTarget] = useState<ReservationDisplay | null>(null);

    // Time slots from 8:00 to 20:00 in 30-minute intervals
    const timeSlots: TimeSlot[] = [];
    for (let hour = 8; hour <= 20; hour++) {
        timeSlots.push({ hour, minute: 0 });
        if (hour < 20) {
            timeSlots.push({ hour, minute: 30 });
        }
    }

    // Get week days starting from Monday
    const getWeekDays = (date: Date): Date[] => {
        const days: Date[] = [];
        const current = new Date(date);
        const day = current.getDay();
        const diff = current.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Monday start
        current.setDate(diff);

        for (let i = 0; i < 7; i++) {
            const newDate = new Date(current);
            newDate.setDate(current.getDate() + i);
            days.push(newDate);
        }
        return days;
    };

    const weekDays = getWeekDays(currentDate);

    // Récupère les salles (au montage uniquement)
    useEffect(() => {
        const fetchRooms = async () => {
            try {
                const response = await fetch("/api/room");
                const data: Room[] = await response.json();
                setRooms(data);
            } catch (error) {
                console.error("Error fetching rooms:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchRooms();
    }, []);

    // Définit automatiquement la première salle si aucune n'est sélectionnée
    useEffect(() => {
        if (!selectedRoom && rooms.length > 0) {
            setSelectedRoom(rooms[0].id);
        }
    }, [rooms, selectedRoom]);

    // Extract reservations from selected room
    useEffect(() => {
        if (!selectedRoom || rooms.length === 0) return;

        const selectedRoomData = rooms.find((room) => room.id === selectedRoom);
        if (selectedRoomData) {
            const roomReservations: ReservationDisplay[] = selectedRoomData.reservation.map((res) => ({
                id: res.id,
                client: res.client,
                startDate: new Date(res.start),
                endDate: new Date(res.end),
                roomName: selectedRoom,
            }));
            setReservations(roomReservations);
            // console.log(roomReservations);
        } else {
            setReservations([]);
        }
        
    }, [selectedRoom, rooms]);

    const selectedRoomName = rooms.find((r) => r.id === selectedRoom)?.name ?? selectedRoom;

    const formatTime = (slot: TimeSlot): string => {
        return `${slot.hour.toString().padStart(2, "0")}:${slot.minute.toString().padStart(2, "0")}`;
    };

    const isToday = (date: Date): boolean => {
        const today = new Date();
        return date.toDateString() === today.toDateString();
    };

    const goToPreviousWeek = () => {
        const newDate = new Date(currentDate);
        newDate.setDate(currentDate.getDate() - 7);
        setCurrentDate(newDate);
    };

    const goToNextWeek = () => {
        const newDate = new Date(currentDate);
        newDate.setDate(currentDate.getDate() + 7);
        setCurrentDate(newDate);
    };

    const goToToday = () => {
        setCurrentDate(new Date());
    };

    const isSlotReserved = (day: Date, timeSlot: TimeSlot): ReservationDisplay | null => {
        const slotStart = new Date(day);
        slotStart.setHours(timeSlot.hour, timeSlot.minute, 0, 0);
        const slotEnd = new Date(slotStart);
        slotEnd.setMinutes(slotEnd.getMinutes() + 30);

        return (
            reservations.find((res) => {
                return res.startDate < slotEnd && res.endDate > slotStart;
            }) || null
        );
    };

    const getSlotPosition = (day: Date, timeSlot: TimeSlot, reservation: ReservationDisplay | null): 'single' | 'start' | 'middle' | 'end' => {
        if (!reservation) return 'single';
        
        const slotStart = new Date(day);
        slotStart.setHours(timeSlot.hour, timeSlot.minute, 0, 0);
        const slotEnd = new Date(slotStart);
        slotEnd.setMinutes(slotEnd.getMinutes() + 30);
        
        const isStart = Math.abs(slotStart.getTime() - reservation.startDate.getTime()) < 1000;
        const isEnd = Math.abs(slotEnd.getTime() - reservation.endDate.getTime()) < 1000;
        
        if (isStart && isEnd) return 'single';
        if (isStart) return 'start';
        if (isEnd) return 'end';
        return 'middle';
    };

    const handleSlotClick = (day: Date, timeSlot: TimeSlot) => {
        if (isSlotReserved(day, timeSlot)) return;
        const dateStr = day.toISOString().split('T')[0];
        const start = `${timeSlot.hour.toString().padStart(2, '0')}:${timeSlot.minute.toString().padStart(2, '0')}`;
        const endDate = new Date();
        endDate.setHours(timeSlot.hour, timeSlot.minute + 30, 0, 0);
        const end = `${endDate.getHours().toString().padStart(2, '0')}:${endDate.getMinutes().toString().padStart(2, '0')}`;
        setReservationDate(dateStr);
        setStartTime(start);
        setEndTime(end);
        setClientName("");
        setSelectedTimeSlot({ day, time: timeSlot });
    };

    const handleCreateReservation = async () => {
        if (!selectedTimeSlot || !selectedRoom || !clientName.trim() || !reservationDate) {
            alert("Veuillez remplir tous les champs.");
            return;
        }

        const [startHour, startMin] = startTime.split(':').map(Number);
        const [endHour, endMin] = endTime.split(':').map(Number);

        const start = new Date(reservationDate);
        start.setHours(startHour, startMin, 0, 0);
        const end = new Date(reservationDate);
        end.setHours(endHour, endMin, 0, 0);

        if (end <= start) {
            alert("L'heure de fin doit être après l'heure de début.");
            return;
        }

        // Vérifier les chevauchements
        const hasOverlap = reservations.some((res) => {
            return res.startDate < end && res.endDate > start;
        });

        if (hasOverlap) {
            alert("Cette plage horaire chevauche une réservation existante.");
            return;
        }

        const selectedRoomId: string = convertRecordToId(selectedRoom);

        try {
            const response = await fetch(`/api/room/${selectedRoomId}/reservation`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    client: clientName,
                    start: start.toISOString(),
                    end: end.toISOString(),
                }),
            });

            if (response.ok) {
                // Refresh rooms to get updated reservation list
                const roomsResponse = await fetch("/api/room");
                const updatedRooms: Room[] = await roomsResponse.json();
                setRooms(updatedRooms);
                setSelectedTimeSlot(null);
            }
        } catch (error) {
            console.error("Error creating reservation:", error);
        }
    };

    const handleDeleteReservation = async () => {
        if (!deleteTarget) return;
        try {
            const roomId = convertRecordToId(selectedRoom);
            const response = await fetch(`/api/room/${roomId}/reservation`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reservation: deleteTarget.id })
            });

            console.log(response);
            
            if (response.ok) {
                // Close the modal immediately after a successful deletion
                setDeleteTarget(null);
                // Refresh rooms in the background; do not block modal closing
                try {
                    const roomsResponse = await fetch('/api/room');
                    if (roomsResponse.ok) {
                        const updatedRooms: Room[] = await roomsResponse.json();
                        setRooms(updatedRooms);
                    }
                } catch (refreshError) {
                    console.error('Error refreshing rooms after deletion:', refreshError);
                }
            }
        } catch (error) {
            console.error('Error deleting reservation:', error);
        }
    };

    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-900">
                <div className="text-lg text-zinc-600 dark:text-zinc-400">Chargement du calendrier…</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900 p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Calendrier des salles</h1>
                        <p className="text-zinc-600 dark:text-zinc-400">
                            {weekDays[0].toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={goToPreviousWeek}
                            className="px-4 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                        >
                            ← Semaine précédente
                        </button>
                        <button
                            type="button"
                            onClick={goToToday}
                            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                        >
                            Aujourd'hui
                        </button>
                        <button
                            type="button"
                            onClick={goToNextWeek}
                            className="px-4 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                        >
                            Semaine suivante →
                        </button>
                    </div>
                </div>

                {/* Room Selector */}
                <div className="mb-6">
                    <label htmlFor="room-select" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                        Sélectionner une salle
                    </label>
                    <select
                        id="room-select"
                        value={selectedRoom}
                        onChange={(e) => setSelectedRoom(e.target.value)}
                        className="px-4 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        {rooms.map((room) => (
                            <option key={room.id} value={room.id}>
                                {room.name} (Capacité: {room.capacity})
                            </option>
                        ))}
                    </select>
                </div>

                {/* Calendar Grid */}
                <div className="bg-white dark:bg-zinc-800 rounded-lg shadow-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        <div className="inline-block min-w-full">
                            {/* Header with days */}
                            <div className="grid grid-cols-8 border-b border-zinc-200 dark:border-zinc-700">
                                <div className="p-4 bg-zinc-100 dark:bg-zinc-900 font-medium text-zinc-900 dark:text-zinc-50">Heure</div>
                                {weekDays.map((day) => (
                                    <div
                                        key={day.toISOString()}
                                        className={`p-4 text-center font-medium ${
                                            isToday(day)
                                                ? "bg-blue-100 dark:bg-blue-900 text-blue-900 dark:text-blue-100"
                                                : "bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50"
                                        }`}
                                    >
                                        <div className="text-xs opacity-70">{day.toLocaleDateString("fr-FR", { weekday: "short" })}</div>
                                        <div className="text-lg font-bold">{day.getDate()}</div>
                                    </div>
                                ))}
                            </div>

                            {/* Time slots */}
                            {timeSlots.map((slot, slotIndex) => (
                                <div key={`${slot.hour}-${slot.minute}`} className="grid grid-cols-8">
                                    <div className={`p-3 bg-zinc-50 dark:bg-zinc-900 text-sm font-medium text-zinc-600 dark:text-zinc-400 border-r border-zinc-200 dark:border-zinc-700 ${slotIndex < timeSlots.length - 1 ? 'border-b border-zinc-200 dark:border-zinc-700' : ''}`}>
                                        {formatTime(slot)}
                                    </div>
                                    {weekDays.map((day) => {
                                        const reservation = isSlotReserved(day, slot);
                                        const position = getSlotPosition(day, slot, reservation);
                                        const isSelected =
                                            selectedTimeSlot?.day.toDateString() === day.toDateString() &&
                                            selectedTimeSlot?.time.hour === slot.hour &&
                                            selectedTimeSlot?.time.minute === slot.minute;

                                        const borderClasses = reservation
                                            ? position === 'middle'
                                                ? 'border-r'
                                                : position === 'end'
                                                ? 'border-r border-b border-zinc-200 dark:border-zinc-700'
                                                : position === 'start'
                                                ? 'border-r'
                                                : 'border-r border-b border-zinc-200 dark:border-zinc-700'
                                            : slotIndex < timeSlots.length - 1
                                            ? 'border-r border-b border-zinc-200 dark:border-zinc-700'
                                            : 'border-r border-zinc-200 dark:border-zinc-700';

                                        return (
                                            <button
                                                type="button"
                                                key={`${day.toISOString()}-${slot.hour}-${slot.minute}`}
                                                onClick={() => (reservation ? setDeleteTarget(reservation) : handleSlotClick(day, slot))}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter" || e.key === " ") {
                                                        e.preventDefault();
                                                        if (reservation) setDeleteTarget(reservation); else handleSlotClick(day, slot);
                                                    }
                                                }}
                                                className={`p-2 ${borderClasses} min-h-[60px] cursor-pointer transition-colors text-left ${
                                                    reservation
                                                        ? "bg-blue-500 hover:bg-blue-600"
                                                        : isSelected
                                                          ? "bg-green-200 dark:bg-green-800"
                                                          : "bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                                                }`}
                                            >
                                                {reservation && position === 'start' && <div className="text-xs text-white font-medium">{reservation.client}</div>}
                                                {reservation && position === 'single' && <div className="text-xs text-white font-medium">{reservation.client}</div>}
                                            </button>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Reservation Modal */}
                {selectedTimeSlot && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-zinc-800 rounded-lg p-6 max-w-md w-full mx-4">
                            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mb-4">Créer une réservation</h2>
                            <div className="mb-4 space-y-4">
                                <div>
                                    <span className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                        Salle
                                    </span>
                                    <div className="px-3 py-2 bg-zinc-100 dark:bg-zinc-900 rounded text-zinc-900 dark:text-zinc-50">
                                        {selectedRoomName}
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="reservation-date" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                        Date
                                    </label>
                                    <input
                                        id="reservation-date"
                                        type="date"
                                        value={reservationDate}
                                        onChange={(e) => setReservationDate(e.target.value)}
                                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="client-name" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                        Nom du client
                                    </label>
                                    <input
                                        id="client-name"
                                        type="text"
                                        value={clientName}
                                        onChange={(e) => setClientName(e.target.value)}
                                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        placeholder="Entrez le nom"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="start-time" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                        Heure de début
                                    </label>
                                    <input
                                        id="start-time"
                                        type="time"
                                        value={startTime}
                                        onChange={(e) => setStartTime(e.target.value)}
                                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="end-time" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                        Heure de fin
                                    </label>
                                    <input
                                        id="end-time"
                                        type="time"
                                        value={endTime}
                                        onChange={(e) => setEndTime(e.target.value)}
                                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={handleCreateReservation}
                                    className="flex-1 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                                >
                                    Confirmer
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedTimeSlot(null)}
                                    className="flex-1 px-4 py-2 rounded-lg bg-zinc-300 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 hover:bg-zinc-400 dark:hover:bg-zinc-600 transition-colors"
                                >
                                    Annuler
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Delete Reservation Modal */}
                {deleteTarget && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-zinc-800 rounded-lg p-6 max-w-md w-full mx-4">
                            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mb-4">Supprimer la réservation</h2>
                            <div className="mb-4 text-zinc-700 dark:text-zinc-300 space-y-1">
                                <p>Client : <span className="font-medium">{deleteTarget.client}</span></p>
                                <p>Salle : <span className="font-medium">{selectedRoomName}</span></p>
                                <p>
                                    Période :
                                    <span className="font-medium ml-1">
                                        {`${String(deleteTarget.startDate.getHours()).padStart(2,'0')}:${String(deleteTarget.startDate.getMinutes()).padStart(2,'0')} → ${String(deleteTarget.endDate.getHours()).padStart(2,'0')}:${String(deleteTarget.endDate.getMinutes()).padStart(2,'0')}`}
                                    </span>
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={handleDeleteReservation}
                                    className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
                                >
                                    Supprimer
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDeleteTarget(null)}
                                    className="flex-1 px-4 py-2 rounded-lg bg-zinc-300 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 hover:bg-zinc-400 dark:hover:bg-zinc-600 transition-colors"
                                >
                                    Annuler
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Delete */}
                {selectedTimeSlot && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-zinc-800 rounded-lg p-6 max-w-md w-full mx-4">
                            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mb-4">Créer une réservation</h2>
                            <div className="mb-4 space-y-4">
                                <div>
                                    <span className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                        Salle
                                    </span>
                                    <div className="px-3 py-2 bg-zinc-100 dark:bg-zinc-900 rounded text-zinc-900 dark:text-zinc-50">
                                        {selectedRoomName}
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="reservation-date" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                        Date
                                    </label>
                                    <input
                                        id="reservation-date"
                                        type="date"
                                        value={reservationDate}
                                        onChange={(e) => setReservationDate(e.target.value)}
                                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="client-name" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                        Nom du client
                                    </label>
                                    <input
                                        id="client-name"
                                        type="text"
                                        value={clientName}
                                        onChange={(e) => setClientName(e.target.value)}
                                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        placeholder="Entrez le nom"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="start-time" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                        Heure de début
                                    </label>
                                    <input
                                        id="start-time"
                                        type="time"
                                        value={startTime}
                                        onChange={(e) => setStartTime(e.target.value)}
                                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="end-time" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                        Heure de fin
                                    </label>
                                    <input
                                        id="end-time"
                                        type="time"
                                        value={endTime}
                                        onChange={(e) => setEndTime(e.target.value)}
                                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={handleCreateReservation}
                                    className="flex-1 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                                >
                                    Confirmer
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedTimeSlot(null)}
                                    className="flex-1 px-4 py-2 rounded-lg bg-zinc-300 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 hover:bg-zinc-400 dark:hover:bg-zinc-600 transition-colors"
                                >
                                    Annuler
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {/* Legend */}
                <div className="mt-6 flex gap-4 text-sm text-zinc-600 dark:text-zinc-400">
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded"></div>
                        <span>Disponible</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-blue-500 rounded"></div>
                        <span>Réservé</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-green-200 dark:bg-green-800 rounded"></div>
                        <span>Sélectionné</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
