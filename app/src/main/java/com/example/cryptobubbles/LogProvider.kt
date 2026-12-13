package com.example.cryptobubbles

import android.content.ContentProvider
import android.content.ContentValues
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import java.io.File

/* Отдаёт файл журнала ошибок другим приложениям (Claude, Telegram…) через окно «Поделиться».
   Доступ только на чтение и только к файлам из папки cache/share. */
class LogProvider : ContentProvider() {
    companion object { const val AUTH = "com.example.cryptobubbles.logs" }
    private fun file(uri: Uri): File? {
        val n = uri.lastPathSegment ?: return null
        val f = File(File(context!!.cacheDir, "share"), n)
        return if (f.exists() && f.parentFile?.name == "share" && !n.contains("/")) f else null
    }
    override fun onCreate() = true
    override fun getType(uri: Uri) = "text/plain"
    override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor? {
        val f = file(uri) ?: return null
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY)
    }
    override fun query(uri: Uri, p: Array<out String>?, s: String?, a: Array<out String>?, o: String?): Cursor? {
        val f = file(uri) ?: return null
        val c = MatrixCursor(arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE))
        c.addRow(arrayOf<Any>(f.name, f.length()))
        return c
    }
    override fun insert(uri: Uri, v: ContentValues?): Uri? = null
    override fun delete(uri: Uri, s: String?, a: Array<out String>?) = 0
    override fun update(uri: Uri, v: ContentValues?, s: String?, a: Array<out String>?) = 0
}
