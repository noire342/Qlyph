// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
package it.noire342.beyondcode

import android.content.Context
import android.graphics.BitmapFactory
import android.os.Looper
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import java.io.InterruptedIOException
import java.io.OutputStream
import java.util.concurrent.locks.ReentrantLock

/**
 * Single-image, offline high-density optical (BC03) & dense archive transport.
 * Calls are blocking and must be made on a worker thread. The caller owns both
 * streams and validates restored bytes before applying them.
 */
object BeyondCode {
    private val processLock = ReentrantLock(true)

    private fun limit(): Int = minOf(MAX_BYTES.toLong(), Runtime.getRuntime().maxMemory() / 3).toInt()

    private fun <T> serialized(operation: () -> T): T {
        check(Looper.myLooper() != Looper.getMainLooper()) { "Run the codec on a worker thread" }
        try {
            processLock.lockInterruptibly()
        } catch (_: InterruptedException) {
            Thread.currentThread().interrupt()
            throw InterruptedIOException()
        }
        try {
            return operation()
        } finally {
            processLock.unlock()
        }
    }

    /**
     * Returns true when encoded as a photographable BC03 optical code, false for
     * a dense digital PNG. Use nativeOnly for a pure digital copy with no WebView.
     */
    fun encode(
        context: Context,
        payload: ByteArray,
        output: OutputStream,
        nativeOnly: Boolean = false,
    ): Boolean = serialized {
        valid(payload.size in 1..limit())
        val result = if (!nativeOnly && payload.size <= 12 * MIB) {
            try {
                LocalCodec.process(context, LocalCodec.Operation.PACK, payload, limit())
            } catch (cancelled: InterruptedIOException) {
                throw cancelled
            } catch (_: IOException) {
                null
            }
        } else {
            null
        }
        if (result?.kind == LocalCodec.ResultKind.PNG) {
            output.write(result.bytes)
            output.flush()
            true
        } else {
            val envelope = if (result != null) Envelope.packed(result.bytes) else Envelope.stored(payload)
            DensePng.write(envelope, output)
            false
        }
    }

    fun decode(context: Context, input: InputStream): ByteArray = serialized {
        val source = input.buffered(64 * 1024)
        val head = ByteArray(44)
        source.mark(64)
        java.io.DataInputStream(source).readFully(head)
        source.reset()
        val limit = limit()
        if (DensePng.recognizes(head)) {
            val body = DensePng.read(source, limit)
            Envelope.open(body, limit) { data, length ->
                LocalCodec.process(context, LocalCodec.Operation.EXPAND, data, length).bytes
            }
        } else {
            val media = when {
                head.intAt(0) == 0x89504e47.toInt() -> "image/png"
                head.intAt(0) ushr 8 == 0xffd8ff -> "image/jpeg"
                head.intAt(0) == 0x52494646 && head.intAt(8) == 0x57454250 -> "image/webp"
                else -> throw IOException("Unsupported Beyond Code image")
            }
            val bytes = readBounded(source, minOf(limit, 40 * MIB))
            val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)
            valid(options.outWidth in 1..16384 && options.outHeight in 1..16384)
            valid(options.outWidth.toLong() * options.outHeight <= 64_000_000L)
            LocalCodec.process(context, LocalCodec.Operation.READ, bytes, limit, media = media).bytes
        }
    }

    private fun readBounded(input: InputStream, max: Int): ByteArray {
        val output = ByteArrayOutputStream()
        val buf = ByteArray(64 * 1024)
        while (true) {
            if (Thread.currentThread().isInterrupted) throw InterruptedIOException()
            val n = input.read(buf)
            if (n < 0) return output.toByteArray()
            valid(n > 0 && n <= max - output.size())
            output.write(buf, 0, n)
        }
    }
}
