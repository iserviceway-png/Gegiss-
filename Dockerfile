# GEGISS — image pour Render (Apache + PHP 8.3 + PostgreSQL). Aucun secret dans l'image : tout vient des variables d'environnement Render.
FROM php:8.3-apache
RUN apt-get update && apt-get install -y --no-install-recommends libpq-dev libzip-dev \
 && docker-php-ext-install pdo_pgsql pgsql \
 && a2enmod rewrite headers expires deflate remoteip \
 && rm -rf /var/lib/apt/lists/*
COPY docker/gegiss-apache.conf /etc/apache2/conf-available/gegiss.conf
RUN a2enconf gegiss \
 && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
 && printf 'expose_php=Off\ndisplay_errors=Off\nlog_errors=On\nerror_log=/dev/stderr\nsession.cookie_httponly=1\nsession.cookie_secure=1\nupload_max_filesize=150M\npost_max_size=160M\nmax_execution_time=600\nmax_input_time=600\n' > "$PHP_INI_DIR/conf.d/zz-gegiss.ini"
# Dossiers HORS web : config/, database/, security/, storage/ (seul /var/www/html est servi)
COPY config /var/www/config
COPY security /var/www/security
COPY storage /var/www/storage
COPY public_html /var/www/html
RUN mkdir -p /var/www/storage/logs /var/www/storage/courrier && chown -R www-data:www-data /var/www/storage \
 && find /var/www/html /var/www/config -type d -exec chmod 755 {} \; && find /var/www/html /var/www/config -type f -exec chmod 644 {} \;
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh
ENV PORT=10000 TRUST_PROXY=1
EXPOSE 10000
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
