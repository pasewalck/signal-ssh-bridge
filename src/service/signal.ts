import axios from "axios";
import WebSocket from 'ws';
import { SIGNAL_CLI_REST_API_KEY, SIGNAL_CLI_REST_API_NMB, SIGNAL_CLI_REST_API_URL } from "../lib/config";

class SignalMessage {
    context: Context;
    source: string;
    sourceName: string;
    message: string;

    constructor(source: string, sourceName: string, message: string, context: Context) {
        this.context = context;
        this.source = source
        this.sourceName = sourceName
        this.message = message;
    }
}

interface Context {
    uniqueContextId: string;
    sendMessageRecipient: string;
    isGroupChat: boolean;
    sendMessage(message: string): Promise<void>;
    typing(indicator: boolean): Promise<void>;
}

class DirectChatContext implements Context {
    userId: string;

    constructor(userId: string) {
        this.userId = userId;
    }

    get uniqueContextId() {
        return this.userId;
    }

    get sendMessageRecipient() {
        return this.userId;
    }

    get isGroupChat() {
        return false;
    }

    async sendMessage(message: string) {
        await sendMessage(this.sendMessageRecipient, message);
    }

    async typing(indicator: boolean) {
        await typing(this.sendMessageRecipient, indicator);
    }
}

class GroupChatContext implements Context {
    group: SignalGroup;

    constructor(group: SignalGroup) {
        this.group = group;
    }

    get uniqueContextId() {
        return this.group.id;
    }

    get sendMessageRecipient() {
        return this.group.id;
    }

    get isGroupChat() {
        return true;
    }

    async sendMessage(message: string) {
        await sendMessage(this.sendMessageRecipient, message);
    }

    async typing(indicator: boolean) {
        await typing(this.sendMessageRecipient, indicator);
    }
}

interface SignalCliRecieve {
    envelope: {
        source: string;
        sourceUuid: string;
        sourceName: string;
        dataMessage?: {
            message?: string;
            timestamp?: number;
            groupInfo?: {
                groupId: string
            }
        };
    };
}

interface SendMessageRequest {
    message: string;
    number: string;
    recipients: string[];
}

interface CreateGroupRequest {
    name: string;
    description: string;
    members: string[];
    permissions: object;
    group_link: string;
    expiration_time: number;
}

interface SignalGroup {
    id: string;
    internal_id: string;
    name?: string;
    description?: string;
    members: string[];
    inviteLink?: string;
    blocked?: boolean;
}

const API_ENDPOINTS = {
    RECEIVE: `/v1/receive/`,
    SEND: `/v2/send`,
    TYPING_INDICATOR: `/v1/typing-indicator/`,
    GROUPS: `/v1/groups/`,
};

const axios_options = {
    headers: {
        "Authorization": `Bearer ${SIGNAL_CLI_REST_API_KEY}`,
        "Content-Type": "application/json",
    },
}

export function receiveMessages(onMessage: (message: SignalMessage) => void) {
    const ws = new WebSocket(`${SIGNAL_CLI_REST_API_URL}${API_ENDPOINTS.RECEIVE}${encodeURIComponent(SIGNAL_CLI_REST_API_NMB)}`, axios_options);

    console.log(SIGNAL_CLI_REST_API_NMB)


    ws.on('open', () => {
        console.log("Connected to WebSocket");
    });

    ws.on('message', async (result: any) => {
        const data: SignalCliRecieve = JSON.parse(result);
        if (data.envelope.dataMessage && data.envelope.dataMessage?.message) {
            const group = data.envelope.dataMessage?.groupInfo ? await getSignalGroup(data.envelope.dataMessage?.groupInfo.groupId) : null
            const context = group ? new GroupChatContext(group) : new DirectChatContext(data.envelope.sourceUuid)
            onMessage(new SignalMessage(data.envelope.sourceUuid, data.envelope.sourceName, data.envelope.dataMessage?.message, context))
        }
    });

    ws.on('error', (error: Error) => {
        console.error("WebSocket error:", error.message);
    });

    ws.on('close', () => {
        console.log("WebSocket connection closed");
    });

    const cleanup = () => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.close();
            console.log("WebSocket connection closed gracefully");
        }
    };

    process.on('SIGINT', () => {
        cleanup();
        process.exit(0);
    });

    process.on('SIGTERM', () => {
        cleanup();
        process.exit(0);
    });
}

export async function sendMessage(target: string, message: string): Promise<void> {

    const request: SendMessageRequest = {
        message,
        recipients: [target],
        number: SIGNAL_CLI_REST_API_NMB,
    }

    try {
        await axios.post(
            `${SIGNAL_CLI_REST_API_URL}${API_ENDPOINTS.SEND}`,
            request,
            axios_options
        );
    } catch (error: any) {
        throw error;
    }
}

export async function createSignalGroup(name: string, description: string, members: string[]): Promise<string> {

    const request: CreateGroupRequest = {
        name: name,
        description: description,
        members: members,
        permissions: {
        },
        group_link: "disabled",
        expiration_time: 0
    }

    try {
        const result: {
            data: { id: string }
        } = await axios.post(
            `${SIGNAL_CLI_REST_API_URL}${API_ENDPOINTS.GROUPS}${encodeURIComponent(SIGNAL_CLI_REST_API_NMB)}`,
            request,
            axios_options
        );
        return result.data.id
    } catch (error: any) {
        throw error;
    }
}

export async function typing(target: string, start: boolean) {
    try {
        await (start ? axios.put : axios.delete)(
            `${SIGNAL_CLI_REST_API_URL}${API_ENDPOINTS.TYPING_INDICATOR}${encodeURIComponent(SIGNAL_CLI_REST_API_NMB)}`, { recipient: target }, axios_options
        );
    } catch (error: any) {
        throw error;
    }
}

export async function getSignalGroups(): Promise<SignalGroup[]> {
    try {
        const response = await axios.get(
            `${SIGNAL_CLI_REST_API_URL}${API_ENDPOINTS.GROUPS}${encodeURIComponent(SIGNAL_CLI_REST_API_NMB)}`, axios_options);
        return response.data;
    } catch (error: any) {
        throw error;
    }
}

export async function getSignalGroupById(id: string): Promise<SignalGroup | null> {
    const groups = await getSignalGroups()
    const group = groups.find(g => g.id === id);
    return group ?? null;
}

export async function getSignalGroup(internalId: string): Promise<SignalGroup | null> {
    const groups = await getSignalGroups()
    const group = groups.find(g => g.internal_id === internalId);
    return group ?? null;
}