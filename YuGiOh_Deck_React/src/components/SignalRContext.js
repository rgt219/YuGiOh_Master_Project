'use client'; // 👈 Must be Line 1 for React Context & WebSockets

import React, { createContext, useContext, useEffect, useState } from 'react';
import * as signalR from '@microsoft/signalr';

// ⚡ Updated to Next.js env variable prefix
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.happybush-e43d89b2.eastus.azurecontainerapps.io';
const FEED_SIZE = 15;
const SignalRContext = createContext();

export const SignalRProvider = ({ children }) => {
    const [activities, setActivities] = useState([]);
    const [connection, setConnection] = useState(null);
    const [showToast, setShowToast] = useState(false);
    const [latestActivity, setLatestActivity] = useState(null);

    useEffect(() => {
        let isMounted = true;

        // 🚀 1. Fetch the most recent items from MongoDB on page load
        fetch(`${API_BASE_URL}/api/analytics/recent-activity?limit=${FEED_SIZE}`)
            .then(res => res.ok ? res.json() : [])
            .then(data => {
                if (isMounted && Array.isArray(data) && data.length > 0) {
                    const mappedData = data.map(item => ({
                        id: item.id,
                        username: item.username || item.userName || "Duelist",
                        action: item.action || "published",
                        title: item.title || "New Deck",
                        mainDeck: item.mainDeck || [],
                        extraDeck: item.extraDeck || []
                    }));
                    setActivities(mappedData);
                }
            })
            .catch(err => console.warn('Could not load activity history from DB:', err));

        // 🚀 2. Connect SignalR for incoming real-time broadcasts
        const newConnection = new signalR.HubConnectionBuilder()
            .withUrl(`${API_BASE_URL}/activityHub`)
            .withAutomaticReconnect()
            .build();

        newConnection.start()
            .then(() => {
                if (!isMounted) {
                    newConnection.stop();
                    return;
                }

                console.log("Global SignalR Connected!");

                newConnection.on("ReceiveActivity", (activity) => {
                    if (!activity) return;

                    console.log("Global Realtime Event Received:", activity);

                    const newActivity = {
                        id: activity.id,
                        username: activity.username || activity.userName || "Duelist",
                        action: activity.action || "published",
                        title: activity.title || "New Deck",
                        mainDeck: activity.mainDeck || [],
                        extraDeck: activity.extraDeck || []
                    };

                    setActivities(prev => [newActivity, ...prev].slice(0, FEED_SIZE));
                    setLatestActivity(newActivity);
                    setShowToast(true);
                });

                setConnection(newConnection);
            })
            .catch(err => {
                if (isMounted) {
                    console.warn("SignalR Connection Warning: ", err);
                }
            });

        return () => {
            isMounted = false;
            if (newConnection) {
                newConnection.stop().catch(() => {});
            }
        };
    }, []);

    return (
        <SignalRContext.Provider value={{
            activities,
            connection,
            showToast,
            setShowToast,
            latestActivity
        }}>
            {children}
        </SignalRContext.Provider>
    );
};

export const useSignalR = () => useContext(SignalRContext);