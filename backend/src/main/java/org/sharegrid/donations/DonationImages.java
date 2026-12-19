package org.sharegrid.donations;

import java.awt.image.BufferedImage;
import java.io.*;
import java.util.*;
import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Component
class DonationImages {
    private final JdbcTemplate db;

    DonationImages(JdbcTemplate db) { this.db = db; }

    // Only decoded pixels are retained. Discard filenames, trailers and source metadata.
    private byte[] normalize(MultipartFile file) {
        if (file.isEmpty() || file.getSize() > 5242880) throw invalid();
        try (var stream = new MemoryCacheImageInputStream(file.getInputStream())) {
            var readers = ImageIO.getImageReaders(stream);
            if (!readers.hasNext()) throw invalid();
            var reader = readers.next();
            try {
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!(format.equals("jpeg") || format.equals("png")) ||
                        !("image/" + format).equals(file.getContentType())) throw invalid();
                reader.setInput(stream,true,true);
                int width = reader.getWidth(0), height = reader.getHeight(0);
                if (width < 1 || height < 1 || width > 10000 || height > 10000 ||
                        (long)width * height > 24000000) throw invalid();
                var params = reader.getDefaultReadParam();
                int sample = Math.max(1, Math.max(width,height)/1400);
                params.setSourceSubsampling(sample,sample,0,0);
                var source = reader.read(0,params);
                var rgb = new BufferedImage(source.getWidth(),source.getHeight(),BufferedImage.TYPE_INT_RGB);
                var g = rgb.createGraphics();
                try { g.drawImage(source,0,0,java.awt.Color.WHITE,null); }
                finally { g.dispose(); }
                var out = new ByteArrayOutputStream();
                ImageIO.write(rgb,"jpeg",out);
                return out.toByteArray();
            } finally { reader.dispose(); }
        } catch (IOException | IllegalArgumentException e) { throw invalid(); }
    }

    private ResponseStatusException invalid() { return new ResponseStatusException(HttpStatus.BAD_REQUEST); }

    void replace(UUID id,List<UUID> keep,List<MultipartFile> files) {
        if (keep.size()+files.size()>5 || new HashSet<>(keep).size()!=keep.size()) throw invalid();
        var existing = db.queryForList("select id from donation_images where donation=?",UUID.class,id);
        if (!existing.containsAll(keep)) throw invalid();
        for (UUID image:existing) {
            int position = keep.indexOf(image);
            if (position<0) db.update("delete from donation_images where id=?",image);
            else db.update("update donation_images set position=? where id=?",position,image);
        }
        int index=keep.size();
        for (var file:files) db.update("insert into donation_images values(?,?,?,?)",
                UUID.randomUUID(),id,normalize(file),index++);
    }
}