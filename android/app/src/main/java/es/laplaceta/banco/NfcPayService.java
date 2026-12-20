package es.laplaceta.banco;

import android.nfc.NdefMessage;
import android.nfc.NdefRecord;
import android.nfc.cardemulation.HostApduService;
import android.os.Bundle;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * Tarjeta virtual de La Placeta (Placeta Tap virtual) por emulación de tarjeta (HCE).
 *
 * El móvil se presenta como una etiqueta NFC Forum Type 4 (AID D2760000850101) con un mensaje NDEF:
 *   1. registro MIME «application/vnd.laplaceta.pay» con el token de un solo uso (lo emite el servidor, /api/nfc/token, 60 s);
 *   2. registro AAR con este paquete, para que otro móvil sin la app proponga abrirla.
 * Lo lee el móvil de quien cobra («Cobrar con NFC», lectura nativa) o cualquier lector NDEF.
 * El token se entrega UNA sola vez: se consume cuando el lector termina de leer el mensaje.
 * Si el lector se va antes de acabar, el token sigue armado hasta que caduque.
 * (No es un pago EMV de Visa/Mastercard: el lector debe hablar NDEF.)
 */
public class NfcPayService extends HostApduService {

    private static final byte[] SW_OK = {(byte) 0x90, 0x00};
    private static final byte[] SW_NOT_FOUND = {0x6A, (byte) 0x82};
    private static final byte[] SW_WRONG_P = {0x6B, 0x00};
    private static final byte[] SW_INS = {0x6D, 0x00};
    private static final byte[] SW_CLA = {0x6E, 0x00};
    private static final byte[] NDEF_AID = {(byte) 0xD2, 0x76, 0x00, 0x00, (byte) 0x85, 0x01, 0x01};
    private static final byte[] LEGACY_AID = {(byte) 0xF0, 0x50, 0x4C, 0x41, 0x43, 0x45, 0x54, 0x41, 0x01};
    private static final String MIME = "application/vnd.laplaceta.pay";
    private static final int MAX_NDEF = 0x0400; // tamaño máximo anunciado del fichero NDEF (con los 2 bytes de longitud)

    static volatile byte[] token;
    static volatile long until;
    static volatile Runnable onRead;

    // Estado de la conexión actual con el lector.
    private boolean appSelected;
    private int selectedFile; // 0 = ninguno, 0xE103 = CC, 0xE104 = NDEF
    private byte[] ndefFile;  // NLEN (2 bytes) + mensaje, fijado al seleccionar la aplicación
    private boolean armedAtSelect;

    /** La llama la app cuando el usuario pulsa «Pagar con NFC» (con la app desbloqueada y abierta). */
    static void arm(String t, int seconds) {
        token = t == null ? null : t.getBytes(StandardCharsets.UTF_8);
        until = System.currentTimeMillis() + Math.max(5, Math.min(seconds, 120)) * 1000L;
    }

    static void disarm() {
        token = null;
    }

    private static byte[] buildNdef(byte[] t) {
        NdefMessage m = new NdefMessage(
                NdefRecord.createMime(MIME, t),
                NdefRecord.createApplicationRecord("es.laplaceta.banco"));
        byte[] msg = m.toByteArray();
        byte[] f = new byte[msg.length + 2];
        f[0] = (byte) (msg.length >> 8);
        f[1] = (byte) msg.length;
        System.arraycopy(msg, 0, f, 2, msg.length);
        return f;
    }

    private static byte[] cc() {
        return new byte[]{
                0x00, 0x0F,             // CCLEN
                0x20,                   // versión de mapeo 2.0
                0x00, 0x3B,             // MLe: máx. bytes por lectura
                0x00, 0x34,             // MLc
                0x04, 0x06,             // TLV: fichero de control NDEF
                (byte) 0xE1, 0x04,      // id del fichero NDEF
                (byte) (MAX_NDEF >> 8), (byte) MAX_NDEF,
                0x00,                   // lectura libre
                (byte) 0xFF             // escritura prohibida
        };
    }

    @Override
    public byte[] processCommandApdu(byte[] c, Bundle extras) {
        if (c == null || c.length < 4) return SW_INS;
        int cla = c[0] & 0xFF, ins = c[1] & 0xFF, p1 = c[2] & 0xFF, p2 = c[3] & 0xFF;
        if (cla != 0x00) return SW_CLA;

        if (ins == 0xA4) { // SELECT
            int lc = c.length > 4 ? c[4] & 0xFF : 0;
            if (p1 == 0x04) { // por nombre (AID)
                if (c.length < 5 + lc) return SW_WRONG_P;
                byte[] aid = Arrays.copyOfRange(c, 5, 5 + lc);
                if (Arrays.equals(aid, NDEF_AID)) {
                    byte[] t = token;
                    if (t == null || System.currentTimeMillis() > until) {
                        appSelected = false;
                        return SW_NOT_FOUND; // sin «Pagar con NFC» activo no se ve ninguna etiqueta
                    }
                    ndefFile = buildNdef(t);
                    armedAtSelect = true;
                    appSelected = true;
                    selectedFile = 0;
                    return SW_OK;
                }
                if (Arrays.equals(aid, LEGACY_AID)) return concat("PZ1".getBytes(StandardCharsets.US_ASCII), SW_OK);
                return SW_NOT_FOUND;
            }
            if (p1 == 0x00 && lc == 2 && c.length >= 7 && appSelected) { // por id de fichero
                int fid = ((c[5] & 0xFF) << 8) | (c[6] & 0xFF);
                if (fid == 0xE103 || fid == 0xE104) { selectedFile = fid; return SW_OK; }
                return SW_NOT_FOUND;
            }
            return SW_NOT_FOUND;
        }

        if (ins == 0xB0) { // READ BINARY
            if (!appSelected || selectedFile == 0) return SW_NOT_FOUND;
            byte[] file = selectedFile == 0xE103 ? cc() : ndefFile;
            int off = (p1 << 8) | p2, le = c.length > 4 ? c[4] & 0xFF : 0;
            if (le == 0) le = 256;
            if (off > file.length) return SW_WRONG_P;
            int n = Math.min(le, file.length - off);
            byte[] out = Arrays.copyOfRange(file, off, off + n);
            if (selectedFile == 0xE104 && armedAtSelect && off + n >= file.length && file.length > 2) {
                // El lector ya tiene el mensaje completo: el token se consume (un solo uso).
                armedAtSelect = false;
                token = null;
                Runnable r = onRead;
                if (r != null) r.run();
            }
            return concat(out, SW_OK);
        }
        return SW_INS;
    }

    private static byte[] concat(byte[] a, byte[] b) {
        byte[] o = Arrays.copyOf(a, a.length + b.length);
        System.arraycopy(b, 0, o, a.length, b.length);
        return o;
    }

    @Override
    public void onDeactivated(int reason) {
        appSelected = false;
        selectedFile = 0;
        ndefFile = null;
        armedAtSelect = false;
    }
}
