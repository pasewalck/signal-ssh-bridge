import { Client } from 'ssh2';
import { KEY_PASSPHRASE } from '../lib/config';

export async function executeCommand(host: string, user: string, sshKey: string, command: string): Promise<{ stdout: string; stderr: string; exitCode: number }> {

    const client = new Client();
    return new Promise((resolve, reject) => {
        client.on('ready', () => {
            client.exec(command, (err, stream) => {
                if (err) return reject(err);
                let stdout = '', stderr = '';
                stream.on('data', (data: any) => stdout += data.toString());
                stream.stderr.on('data', (data) => stderr += data.toString());
                stream.on('close', (exitCode: any) => {
                    client.end();
                    resolve({ stdout, stderr, exitCode: exitCode ?? -1 });
                });
            });
        });
        client.connect({
            host: host,
            port: 22,
            username: user,
            privateKey: sshKey,
            passphrase: KEY_PASSPHRASE
        });
    });
}