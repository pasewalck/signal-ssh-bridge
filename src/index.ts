import { REGISTER_LOCK } from "./lib/config"
import { generateEphemeralKey } from "./lib/ssh-key"
import { checkStore, loadStore, saveStore, stored } from "./lib/store"
import { createSignalGroup, getSignalGroup, getSignalGroupById, receiveMessages, sendMessage } from "./service/signal"
import { executeCommand } from "./service/ssh"

async function main() {
    receiveMessages(async (message) => {
        const id = message.context.uniqueContextId

        if (checkStore(id)) {
            await message.context.typing(true)
            const server = await loadStore(id)
            const { stdout, stderr, exitCode } = await executeCommand(server.host, server.user, server.prvEncKey, message.message)
            if (stdout.length > 2)
                await message.context.sendMessage(stdout)
            else if (stderr.length > 2)
                await message.context.sendMessage(stderr)
        } else {
            const cmd = "/register "
            if (!REGISTER_LOCK && message.message.startsWith(cmd)) {
                const args = message.message.substring(cmd.length).split(" ")
                const { encryptedPrivateKey, sshPublicKey } = await generateEphemeralKey()
                const server: stored = {
                    host: args[0],
                    user: args[1],
                    prvEncKey: encryptedPrivateKey,
                    pubKey: sshPublicKey
                }
                if (args.length == 2) {
                    const description = `🌟 Created Signal SSH Bridge! 🌟\n\nPublic SSH Key:\n\n${sshPublicKey}`
                    const name = "🎛️ " + server.user + '@' + server.host

                    const groupId = await createSignalGroup(name, description, [message.source])
                    await sendMessage(groupId, description)

                    saveStore(groupId, server)
                }
                else {
                    await sendMessage(id, "Use /register $host $user")
                }



            }
            else {
                await sendMessage(id, "Use /register $host $user")
            }
        }


    })
}

main()