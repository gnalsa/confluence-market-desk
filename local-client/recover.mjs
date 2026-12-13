// This owner-only process is never started by the model, web server, or MCP.
import {generateKeyPairSync,privateDecrypt} from 'node:crypto'
import {createInterface} from 'node:readline/promises'
if(!process.stdin.isTTY||!process.stdout.isTTY)throw Error('Use a private interactive terminal')
const pair=generateKeyPairSync('rsa',{modulusLength:3072})
const io=createInterface({input:process.stdin,output:process.stdout})
console.log('Copy this temporary PUBLIC pairing key into the owner panel. Keep this terminal open.')
console.log(pair.publicKey.export({format:'der',type:'spki'}).toString('base64'))
console.log('https://boiler-room-market.aloftloon64.chatgpt.site/admin')
try{
 const box=await io.question('Paste sealed response here and press Return: ')
 const pw=privateDecrypt({key:pair.privateKey,oaepHash:'sha256'},Buffer.from(box.trim(),'base64'))
 if(!/^[A-Za-z0-9_-]{43}$/.test(pw.toString()))throw Error()
 if((await io.question('Private screen only. Type SHOW to reveal the test keystore password: '))==='SHOW'){
 console.log(pw.toString())
 await io.question('Save in Passwords or Keychain, separate from your keystore. Press Return to clear.')
 process.stdout.write('\x1b[2J\x1b[3J\x1b[H')
 }
 pw.fill(0)
}catch{console.error('Pairing failed. Start again with a new pairing key.')}
finally{io.close()}
